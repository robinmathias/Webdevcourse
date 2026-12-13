import express from 'express'
import cookieParser from 'cookie-parser'
import jwt from 'jsonwebtoken'
import pg from 'pg'
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const hash = promisify(scrypt)
const secret = process.env.JWT_SECRET
if (!secret || !process.env.DATABASE_URL) throw Error('Configure DATABASE_URL and JWT_SECRET')
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL })
await db.query(`
  CREATE TABLE IF NOT EXISTS hw4_users (
    id serial PRIMARY KEY, email text UNIQUE NOT NULL, salt text NOT NULL, password_hash text NOT NULL
  );
  CREATE TABLE IF NOT EXISTS hw4_posts (
    id serial PRIMARY KEY, body text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
  );
`)

const app = express()
app.use(express.json(), cookieParser())
app.use((req, res, next) => {
  res.set('Cache-Control', 'no-store')
  if (req.get('Sec-Fetch-Site') === 'cross-site') return res.sendStatus(403)
  next()
})

const cookie = { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production' }
app.post(['/api/signup', '/api/login'], async (req, res) => {
  const { email, password } = req.body || {}
  if (typeof email !== 'string' || !/^\S+@[^\s@]+\.\S+$/.test(email.trim()) ||
      typeof password !== 'string' || !password) {
    return res.status(400).json({ error: 'Enter an email and password.' })
  }
  const address = email.trim().toLowerCase()
  let user
  if (req.path === '/api/signup') {
    const salt = randomBytes(16).toString('hex')
    const digest = await hash(password, salt, 64)
    const result = await db.query(
      'INSERT INTO hw4_users(email,salt,password_hash) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id',
      [address, salt, digest.toString('hex')])
    user = result.rows[0]
    if (!user) return res.status(409).json({ error: 'Email already registered.' })
  } else {
    const result = await db.query('SELECT * FROM hw4_users WHERE email=$1', [address])
    user = result.rows[0]
    if (!user || !timingSafeEqual(await hash(password, user.salt, 64), Buffer.from(user.password_hash, 'hex'))) {
      return res.status(401).json({ error: 'Incorrect email or password.' })
    }
  }
  const token = jwt.sign({ sub: String(user.id) }, secret, { expiresIn: '2h' })
  res.cookie('token', token, { ...cookie, maxAge: 7200000 }).json({ ok: true })
})

app.post('/api/logout', (req, res) => res.clearCookie('token', cookie).json({ ok: true }))
app.use('/api', (req, res, next) => {
  try {
    jwt.verify(req.cookies.token, secret, { algorithms: ['HS256'] })
  } catch {
    return res.status(401).json({ error: 'Please log in.' })
  }
  next()
})
app.get('/api/session', (req, res) => res.json({ ok: true }))
app.get('/api/posts', async (req, res) => {
  res.json((await db.query('SELECT * FROM hw4_posts ORDER BY created_at DESC, id DESC')).rows)
})
app.delete('/api/posts', async (req, res) => {
  const result = await db.query('DELETE FROM hw4_posts')
  res.json({ deleted: result.rowCount })
})

app.param('id', (req, res, next, id) => {
  if (!/^\d+$/.test(id) || Number(id) > 2147483647) return res.status(400).json({ error: 'Invalid ID.' })
  next()
})
async function sendPost(res, sql, params, status = 200) {
  const { rows } = await db.query(sql, params)
  if (!rows.length) return res.status(404).json({ error: 'Post not found.' })
  res.status(status).json(rows[0])
}
function validate(req, res, next) {
  const body = req.body?.body
  if (typeof body !== 'string' || !body.trim()) return res.status(400).json({ error: 'Enter a post.' })
  next()
}
app.get('/api/posts/:id', (req, res) =>
  sendPost(res, 'SELECT * FROM hw4_posts WHERE id=$1', [req.params.id]))
app.post('/api/posts', validate, (req, res) =>
  sendPost(res, 'INSERT INTO hw4_posts(body) VALUES ($1) RETURNING *', [req.body.body.trim()], 201))
app.put('/api/posts/:id', validate, (req, res) =>
  sendPost(res, 'UPDATE hw4_posts SET body=$1 WHERE id=$2 RETURNING *', [req.body.body.trim(), req.params.id]))
app.delete('/api/posts/:id', (req, res) =>
  sendPost(res, 'DELETE FROM hw4_posts WHERE id=$1 RETURNING *', [req.params.id]))
app.use((req, res) => res.status(404).json({ error: 'Unknown endpoint.' }))
app.use((err, req, res, next) => {
  console.error(err.message)
  res.status(err.status || 500).json({ error: 'Request failed.' })
})
app.listen(process.env.PORT || 3000, '127.0.0.1', () => console.log('API ready'))
