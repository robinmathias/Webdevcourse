import { existsSync, writeFileSync, unlinkSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { join } from 'node:path'

// PGBIN võimaldab valida PostgreSQL-i muu paigalduskausta. Tühja tee korral otsitakse programmi PATH-ist.
const bin = process.env.PGBIN || (process.platform === 'win32' ? 'C:/Program Files/PostgreSQL/18/bin' : '')
function run(name, ...args) {
  // Ootame käsu lõppu, sest serverit saab käivitada alles pärast andmekausta loomist.
  execFileSync(join(bin, name), args, { stdio: 'inherit' })
}

// Kui ühenduse aadress on juba keskkonnas olemas, jätame kohaliku serveri seadistamise vahele.
if (process.env.DATABASE_URL) process.exit(0)
// Esimesel käivitusel loome kohaliku andmebaasi parooli ja eraldi võtme JWT allkirjastamiseks.
if (!existsSync('.env')) {
  const password = randomBytes(24).toString('hex')
  writeFileSync('.env', 'DATABASE_URL=postgres://postgres:' + password +
    '@127.0.0.1:55434/postgres\nJWT_SECRET=' + randomBytes(32).toString('hex') + '\nLOCAL_DB=true\n')
}
// Loeme .env väärtused keskkonda. Ainult LOCAL_DB=true lubab sellel skriptil kohalikku serverit käivitada.
process.loadEnvFile()
if (process.env.LOCAL_DB !== 'true') process.exit(0)
// PG_VERSION näitab, et andmekaust on juba loodud. initdb vajab paroolifaili ainult seadistamise ajal.
// finally kustutab ajutise faili ka siis, kui seadistamine ebaõnnestub.
if (!existsSync('.pgdata/PG_VERSION')) {
  writeFileSync('.env.pw', new URL(process.env.DATABASE_URL).password)
  try {
    run('initdb', '-D', '.pgdata', '-U', 'postgres', '-A', 'scram-sha-256',
      '--pwfile=.env.pw', '--locale=C', '-E', 'UTF8')
  } finally {
    unlinkSync('.env.pw')
  }
}
// Kui serveri protsessifail puudub, käivitame PostgreSQL-i ainult selles arvutis pordil 55434.
if (!existsSync('.pgdata/postmaster.pid')) {
  // Parameeter -w paneb pg_ctl ootama, kuni server on valmis. Nii saab Express kohe andmebaasiga ühenduda.
  run('pg_ctl', '-D', '.pgdata', '-l', 'postgres.log', '-o', '-h 127.0.0.1 -p 55434', '-w', 'start')
}
