import { createHash, timingSafeEqual } from 'node:crypto'
import { readFileSync } from 'node:fs'

export const team = process.env.RENDER === 'true' || process.env.TEAM_DEMO === '1'
const secret = process.env.TEAM_CODE || ''
if (team) {
  if (!process.env.DATABASE_URL) throw Error('Missing DATABASE_URL for the shared demo')
  if (secret.trim() !== secret || secret.length < 20 || secret.length > 128)
    throw Error('Set TEAM_CODE to a private invitation code of 20–128 characters')
}

const fingerprint = (v) => createHash('sha256').update(v).digest()
export const invited = (v) =>
  team && typeof v === 'string' && v.length <= 128 && timingSafeEqual(fingerprint(v), fingerprint(secret))
// Rotating the invitation also ends sessions issued with the old one.
export const sessionHash = (value) => fingerprint(team ? secret + ':' + value : value).toString('hex')

export function postgresConfig(connectionString) {
  if (!team) return { connectionString }
  let url
  try {
    url = new URL(connectionString)
  } catch {
    throw Error('Invalid DATABASE_URL')
  }
  if (
    !['postgres:', 'postgresql:'].includes(url.protocol) ||
    !url.password ||
    !url.hostname ||
    (url.port && url.port !== '5432') ||
    url.search ||
    url.hash
  )
    throw Error('Use a PostgreSQL Session pooler URI on port 5432 without parameters')
  // Explicit options keep TLS verification enabled and prevent URI overrides.
  return {
    host: url.hostname,
    port: 5432,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.slice(1)) || 'postgres',
    ssl: {
      rejectUnauthorized: true,
      // Only trust the Supabase project CA for their shared pooler hosts.
      ...(url.hostname.endsWith('.pooler.supabase.com')
        ? { ca: readFileSync(new URL('./supabase-ca.crt', import.meta.url), 'utf8') }
        : {}),
    },
    onConnect: async (client) => {
      await client.query('SET search_path TO medicare')
    },
  }
}
