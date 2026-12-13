import { existsSync, writeFileSync, unlinkSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { join } from 'node:path'

const bin = process.env.PGBIN || (process.platform === 'win32' ? 'C:/Program Files/PostgreSQL/18/bin' : '')
function run(name, ...args) {
  execFileSync(join(bin, name), args, { stdio: 'inherit' })
}

// An external PostgreSQL connection can be supplied instead.
if (process.env.DATABASE_URL) process.exit(0)
if (!existsSync('.env')) {
  const password = randomBytes(24).toString('hex')
  writeFileSync('.env', 'DATABASE_URL=postgres://postgres:' + password +
    '@127.0.0.1:55434/postgres\nJWT_SECRET=' + randomBytes(32).toString('hex') + '\nLOCAL_DB=true\n')
}
process.loadEnvFile()
if (process.env.LOCAL_DB !== 'true') process.exit(0)
if (!existsSync('.pgdata/PG_VERSION')) {
  writeFileSync('.env.pw', new URL(process.env.DATABASE_URL).password)
  try {
    run('initdb', '-D', '.pgdata', '-U', 'postgres', '-A', 'scram-sha-256',
      '--pwfile=.env.pw', '--locale=C', '-E', 'UTF8')
  } finally {
    unlinkSync('.env.pw')
  }
}
if (!existsSync('.pgdata/postmaster.pid')) {
  run('pg_ctl', '-D', '.pgdata', '-l', 'postgres.log', '-o', '-h 127.0.0.1 -p 55434', '-w', 'start')
}
