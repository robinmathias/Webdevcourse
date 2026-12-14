import pg from 'pg'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { randomBytes } from 'node:crypto'

const db = new pg.Client({ connectionString: process.env.DATABASE_URL })
await db.connect()
// Testiserver kasutab search_path kaudu eraldi skeemi, et kustutamist saaks proovida päris postitusi puutumata.
const schema = 'test_' + randomBytes(8).toString('hex')
await db.query('CREATE SCHEMA ' + schema)
// Käivitame API eraldi protsessina, et testida päris HTTP-päringuid koos andmebaasiga.
const server = spawn(process.execPath, ['server.js'], {
  env: { ...process.env, PORT: '31987', PGOPTIONS: '-c search_path=' + schema },
  stdio: ['ignore', 'pipe', 'inherit']
})
let cookie = ''
async function call(method, path, status, data) {
  const res = await fetch('http://127.0.0.1:31987/api/' + path, {
    method, headers: { cookie, 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  })
  // Iga päringu puhul võrdleme tegelikku vastusekoodi oodatuga. Erinevuse korral test katkeb.
  assert.equal(res.status, status, method + ' ' + path + ' returned ' + res.status)
  // Jäljendame brauserit, jättes serveri saadetud küpsise järgmiste päringute jaoks meelde.
  if (res.headers.has('set-cookie')) cookie = res.headers.get('set-cookie').split(';')[0]
  return res.json()
}

try {
  // Enne esimest päringut ootame serveri käivitusteadet.
  await once(server.stdout, 'data')
  const user = { email: 'test@example.com', password: 'testing' }
  // Kontrollime, et sisse logimata kasutaja ei saaks postitusi lugeda ega lisada.
  await call('GET', 'posts', 401)
  await call('POST', 'posts', 401, { body: 'test' })
  await call('POST', 'signup', 200, user)
  await call('GET', 'session', 200)
  // Sama aadressi teine registreerimine peab ebaõnnestuma. Seejärel kontrollime välja- ja sisselogimist.
  await call('POST', 'signup', 409, user)
  await call('POST', 'logout', 200)
  await call('GET', 'session', 401)
  await call('POST', 'login', 401, { ...user, password: 'wrong' })
  await call('POST', 'login', 200, user)
  // Proovime esmalt tühikutega teksti. Seejärel loome postituse ja kasutame vastuses saadud ID-d.
  await call('POST', 'posts', 400, { body: ' ' })
  const post = await call('POST', 'posts', 201, { body: 'hello' })
  assert.ok(post.created_at)
  const path = 'posts/' + post.id
  await call('PUT', path, 200, { body: 'updated' })
  // Loeme postituse uuesti serverist, et kontrollida, kas uus tekst salvestati.
  assert.equal((await call('GET', path, 200)).body, 'updated')
  await call('DELETE', path, 200)
  await call('GET', path, 404)
  // Lisame kaks rida, et kontrollida, kas kõigi postituste kustutamise järel jääb alles tühi loend.
  for (const body of ['one', 'two']) await call('POST', 'posts', 201, { body })
  assert.equal((await call('GET', 'posts', 200)).length, 2)
  await call('DELETE', 'posts', 200)
  assert.deepEqual(await call('GET', 'posts', 200), [])
  console.log('API tests passed')
} finally {
  // Sulgeme testiserveri ja eemaldame ajutise skeemi ka ebaõnnestunud testi järel.
  server.kill()
  await db.query('DROP SCHEMA ' + schema + ' CASCADE')
  await db.end()
}
