import cookieParser from 'cookie-parser'
import express from 'express'
import { attachUser } from './auth.js'
import { isPostgres } from './db.js'
import authRoutes from './routes/auth.js'
import profileRoutes from './routes/profile.js'
import progressRoutes from './routes/progress.js'

const app = express()
const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL) || process.argv.includes('--prod')

if (isProd) {
  app.set('trust proxy', 1)
}

app.use(express.json({ limit: '300kb' }))
app.use(cookieParser())
app.use(attachUser)

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, database: isPostgres() ? 'postgres' : 'sqlite' })
})

app.use('/api/auth', authRoutes)
app.use('/api/profile', profileRoutes)
app.use('/api', progressRoutes)

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' })
})

app.use((err, _req, res, _next) => {
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request payload is too large.' })
  }
  if (err?.status === 503) {
    return res.status(503).json({ error: err.message })
  }
  console.error('Server error:', err?.message || 'unknown error')
  return res.status(500).json({ error: 'Something went wrong on the server.' })
})

export default app
