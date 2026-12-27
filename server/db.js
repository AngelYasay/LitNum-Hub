import fs from 'node:fs'
import path from 'node:path'

function getPostgresUrl() {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || ''
}

export function isPostgres() {
  return Boolean(getPostgresUrl())
}

function toPgPlaceholders(sql) {
  let index = 0
  return sql.replace(/\?/g, () => `$${++index}`)
}

let pgClient = null
let sqliteDb = null
let initPromise = null

async function initPostgres() {
  const { neon } = await import('@neondatabase/serverless')
  const sql = neon(getPostgresUrl())
  pgClient = sql

  await sql`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT,
      bio TEXT NOT NULL DEFAULT '',
      photo TEXT NOT NULL DEFAULT '',
      google_id TEXT UNIQUE,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `
  await sql`
    CREATE TABLE IF NOT EXISTS sessions (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    )
  `
  await sql`CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id)`
  await sql`CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at)`
  await sql`
    CREATE TABLE IF NOT EXISTS level_records (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      module TEXT NOT NULL CHECK (module IN ('literacy', 'numeracy')),
      level INTEGER NOT NULL CHECK (level >= 1),
      points INTEGER NOT NULL DEFAULT 0,
      passed INTEGER NOT NULL DEFAULT 0,
      stars INTEGER NOT NULL DEFAULT 0,
      review_json TEXT,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (user_id, module, level)
    )
  `
  await sql`ALTER TABLE level_records ADD COLUMN IF NOT EXISTS review_json TEXT`
  await sql`
    CREATE TABLE IF NOT EXISTS quest_drafts (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      module TEXT NOT NULL CHECK (module IN ('literacy', 'numeracy')),
      level INTEGER NOT NULL CHECK (level >= 1),
      draft_json TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (user_id, module, level)
    )
  `
}

async function initSqlite() {
  if (process.env.VERCEL) {
    const err = new Error('Database is not configured. Connect Neon Postgres (DATABASE_URL) in Vercel Storage.')
    err.status = 503
    throw err
  }
  const { default: Database } = await import('better-sqlite3')
  const defaultDbPath = path.resolve(import.meta.dirname, '..', 'data', 'litnum.sqlite')
  const dbPath = process.env.DATABASE_PATH
    ? path.resolve(process.cwd(), process.env.DATABASE_PATH)
    : defaultDbPath

  fs.mkdirSync(path.dirname(dbPath), { recursive: true })

  const db = new Database(dbPath)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')

  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      applied_at TEXT NOT NULL
    );
  `)

  const migrationsDir = path.join(import.meta.dirname, 'migrations')
  const files = fs
    .readdirSync(migrationsDir)
    .filter((file) => file.endsWith('.sql'))
    .sort()

  const applied = new Set(
    db
      .prepare('SELECT name FROM schema_migrations')
      .all()
      .map((row) => row.name),
  )

  const insertMigration = db.prepare(
    'INSERT INTO schema_migrations (name, applied_at) VALUES (?, ?)',
  )

  for (const file of files) {
    if (applied.has(file)) continue
    const sqlText = fs.readFileSync(path.join(migrationsDir, file), 'utf8')
    const apply = db.transaction(() => {
      db.exec(sqlText)
      insertMigration.run(file, new Date().toISOString())
    })
    apply()
  }

  sqliteDb = db
}

export function ensureDb() {
  if (!initPromise) {
    initPromise = (isPostgres() ? initPostgres() : initSqlite()).catch((err) => {
      initPromise = null
      throw err
    })
  }
  return initPromise
}

export async function queryOne(sql, params = []) {
  await ensureDb()
  if (pgClient) {
    const rows = await pgClient.query(toPgPlaceholders(sql), params)
    return rows[0] ?? null
  }
  return sqliteDb.prepare(sql).get(...params) ?? null
}

export async function queryAll(sql, params = []) {
  await ensureDb()
  if (pgClient) {
    return await pgClient.query(toPgPlaceholders(sql), params)
  }
  return sqliteDb.prepare(sql).all(...params)
}

export async function execute(sql, params = []) {
  await ensureDb()
  if (pgClient) {
    return await pgClient.query(toPgPlaceholders(sql), params)
  }
  return sqliteDb.prepare(sql).run(...params)
}
