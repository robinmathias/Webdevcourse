import express from 'express'
import cookieParser from 'cookie-parser'
import jwt from 'jsonwebtoken'
import pg from 'pg'
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

// promisify võimaldab oodata scrypti tulemust await abil, kuni Node.js töötleb ka teisi päringuid.
const hash = promisify(scrypt)
// JWT allkirjastamiseks ja kontrollimiseks peab server kasutama sama salajast võtit. Vue seda võtit ei vaja.
const secret = process.env.JWT_SECRET
if (!secret || !process.env.DATABASE_URL) throw Error('Configure DATABASE_URL and JWT_SECRET')
// pg.Pool hoiab PostgreSQL-i ühendusi avatuna, et järgmised päringud saaksid neid uuesti kasutada.
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL })
// Tabelid luuakse ainult siis, kui need puuduvad. UNIQUE välistab korduvad e-posti aadressid.
// Postitustel pole kasutaja ID-d, seega on kõigil kasutajatel ühine postituste loend.
await db.query(`
  CREATE TABLE IF NOT EXISTS hw4_users (
    id serial PRIMARY KEY, email text UNIQUE NOT NULL, salt text NOT NULL, password_hash text NOT NULL
  );
  CREATE TABLE IF NOT EXISTS hw4_posts (
    -- Postituse ID ja loomise aja määrab PostgreSQL. Klient saadab ainult teksti.
    id serial PRIMARY KEY, body text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
  );
`)

const app = express()
// Pärast neid kahte vahevara sisaldab req.body päringu JSON-andmeid ja req.cookies küpsiseid.
app.use(express.json(), cookieParser())
app.use((req, res, next) => {
  // Vastuseid ei salvestata vahemällu. Kui brauser märgib päringu teiselt saidilt tulnuks, keeldume sellest.
  res.set('Cache-Control', 'no-store')
  if (req.get('Sec-Fetch-Site') === 'cross-site') return res.sendStatus(403)
  next()
})

// HttpOnly takistab lehe JavaScriptil küpsist lugeda. SameSite piirab selle saatmist teiste saitide kaudu.
// Tootmiskeskkonnas saadab brauser küpsise ainult HTTPS-ühenduse kaudu.
const cookie = { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production' }
app.post(['/api/signup', '/api/login'], async (req, res) => {
  // Mõlemad vormid saadavad sama kujuga andmed. Kui päringu sisu puudub, kasutame tühja objekti.
  const { email, password } = req.body || {}
  // Kontrollime tüüpe enne tekstimeetodite kasutamist. Vigase sisendi korral lõpetab return päringu vastusega 400.
  if (typeof email !== 'string' || !/^\S+@[^\s@]+\.\S+$/.test(email.trim()) ||
      typeof password !== 'string' || !password) {
    return res.status(400).json({ error: 'Enter an email and password.' })
  }
  // Eemaldame ääretühikud ja muudame tähed väikseks, et sama aadressiga saaks hiljem sisse logida.
  const address = email.trim().toLowerCase()
  let user
  // Aadress määrab, kas loome uue kasutaja või kontrollime olemasoleva kasutaja parooli.
  if (req.path === '/api/signup') {
    // Igale kasutajale loome juhusliku soola, et ka samad paroolid annaksid erinevad räsid.
    // Andmebaasi salvestame soola ja scryptiga arvutatud räsi. Parooli ennast ei säilitata.
    const salt = randomBytes(16).toString('hex')
    const digest = await hash(password, salt, 64)
    // SQL-i kohatäitjate $1, $2 ja $3 väärtused anname eraldi massiivina, et sisendit käsitletaks andmetena.
    // Kui aadress on juba kasutusel, jätab ON CONFLICT lisamise vahele ja RETURNING ei tagasta ID-d.
    const result = await db.query(
      'INSERT INTO hw4_users(email,salt,password_hash) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id',
      [address, salt, digest.toString('hex')])
    user = result.rows[0]
    // 409 tähendab siin, et sama e-posti aadressiga konto on juba olemas.
    if (!user) return res.status(409).json({ error: 'Email already registered.' })
  } else {
    // Kui e-posti aadressi ei leita, on rows tühi ja user jääb määramata.
    const result = await db.query('SELECT * FROM hw4_users WHERE email=$1', [address])
    user = result.rows[0]
    // Arvutame sisestatud parooli räsi salvestatud soolaga. timingSafeEqual võrdleb räsisid püsiva ajaga.
    if (!user || !timingSafeEqual(await hash(password, user.salt, 64), Buffer.from(user.password_hash, 'hex'))) {
      // Anname tundmatu aadressi ja vale parooli korral sama vastuse, et veateade ei avaldaks konto olemasolu.
      return res.status(401).json({ error: 'Incorrect email or password.' })
    }
  }
  // Pärast registreerumist või sisselogimist allkirjastame kaheks tunniks JWT, mille sub tähistab kasutaja ID-d.
  // Küpsise maxAge väljendab sama aega millisekundites.
  const token = jwt.sign({ sub: String(user.id) }, secret, { expiresIn: '2h' })
  res.cookie('token', token, { ...cookie, maxAge: 7200000 }).json({ ok: true })
})

// Väljalogimisel palume brauseril küpsise kustutada. JWT ise kehtib aegumiseni.
app.post('/api/logout', (req, res) => res.clearCookie('token', cookie).json({ ok: true }))
// Express täidab vahevara registreerimise järjekorras. Kõik allpool olevad API päringud läbivad selle kontrolli.
// Ainult kehtiva allkirja ja aegumisajaga JWT korral viib next() päringu edasi.
app.use('/api', (req, res, next) => {
  try {
    jwt.verify(req.cookies.token, secret, { algorithms: ['HS256'] })
  } catch {
    return res.status(401).json({ error: 'Please log in.' })
  }
  next()
})
// Vue Router küsib siit seansi olekut. Puuduva või aegunud küpsise korral vastas vahevara juba koodiga 401.
app.get('/api/session', (req, res) => res.json({ ok: true }))
// Uusimad postitused tulevad esimesena. Võrdse aja korral määrab järjekorra ID.
app.get('/api/posts', async (req, res) => {
  res.json((await db.query('SELECT * FROM hw4_posts ORDER BY created_at DESC, id DESC')).rows)
})
// Ilma WHERE-tingimuseta kustutab päring kõigi kasutajate ühise loendi.
app.delete('/api/posts', async (req, res) => {
  const result = await db.query('DELETE FROM hw4_posts')
  // rowCount näitab kustutatud ridade arvu. Kui loend oli juba tühi, on tulemus 0.
  res.json({ deleted: result.rowCount })
})

// Kontrollime iga :id väärtust enne päringut, et see koosneks numbritest ja mahuks PostgreSQL-i integer-väljale.
app.param('id', (req, res, next, id) => {
  if (!/^\d+$/.test(id) || Number(id) > 2147483647) return res.status(400).json({ error: 'Invalid ID.' })
  next()
})
// Ühe postituse päringud kasutavad sama vastuse loogikat. RETURNING * annab ka muudatuse järel rea tagasi.
// Kui vastava ID-ga rida ei leidu, saab klient vastuse 404.
async function sendPost(res, sql, params, status = 200) {
  const { rows } = await db.query(sql, params)
  if (!rows.length) return res.status(404).json({ error: 'Post not found.' })
  res.status(status).json(rows[0])
}
// Kontrollime teksti ka serveris, sest API-t saab kasutada ilma Vue vormita.
function validate(req, res, next) {
  // Esimene body on kogu päringu sisu, teine on postituse tekst. ?. lubab kontrollida ka puuduva sisuga päringut.
  const body = req.body?.body
  if (typeof body !== 'string' || !body.trim()) return res.status(400).json({ error: 'Enter a post.' })
  next()
}
// GET loeb ühe postituse, POST loob uue (201), PUT muudab olemasolevat ja DELETE kustutab selle.
app.get('/api/posts/:id', (req, res) =>
  sendPost(res, 'SELECT * FROM hw4_posts WHERE id=$1', [req.params.id]))
// Express käivitab esmalt validate-funktsiooni. Alles next() järel jõuab tekst INSERT-päringusse.
app.post('/api/posts', validate, (req, res) =>
  sendPost(res, 'INSERT INTO hw4_posts(body) VALUES ($1) RETURNING *', [req.body.body.trim()], 201))
// Parameetrite järjekord loeb. $1 on uus tekst ja $2 määrab, millist postitust muuta.
app.put('/api/posts/:id', validate, (req, res) =>
  sendPost(res, 'UPDATE hw4_posts SET body=$1 WHERE id=$2 RETURNING *', [req.body.body.trim(), req.params.id]))
app.delete('/api/posts/:id', (req, res) =>
  sendPost(res, 'DELETE FROM hw4_posts WHERE id=$1 RETURNING *', [req.params.id]))
// See 404 puudutab tundmatut aadressi. Puuduva postituse korral annab 404 juba sendPost.
app.use((req, res) => res.status(404).json({ error: 'Unknown endpoint.' }))
// Tehniline veateade läheb serveri logisse. Kasutajale saadame üldise veateate.
app.use((err, req, res, next) => {
  console.error(err.message)
  res.status(err.status || 500).json({ error: 'Request failed.' })
})
// Tavaliselt kuulab API pordil 3000. Testid määravad PORT kaudu teise pordi, et mõlemad saaksid korraga töötada.
app.listen(process.env.PORT || 3000, '127.0.0.1', () => console.log('API ready'))
