import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema'

declare global {
  // eslint-disable-next-line no-var
  var __shambaPool: Pool | undefined
}

function getPostgresConfig() {
  const mode = process.env.DATABASE_SSL ?? 'verify-full'

  if (mode === 'disable') {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('DATABASE_SSL=disable is not allowed in production.')
    }
  } else if (mode !== 'verify-full') {
    throw new Error('DATABASE_SSL must be either verify-full or disable.')
  }

  let connectionString = process.env.DATABASE_URL
  if (connectionString) {
    try {
      const parsed = new URL(connectionString)
      if (parsed.protocol !== 'postgres:' && parsed.protocol !== 'postgresql:') {
        throw new Error('DATABASE_URL must use the postgres or postgresql protocol.')
      }

      // Keep the explicit TLS policy below authoritative; node-postgres can
      // otherwise let connection-string SSL parameters override the SSL object.
      for (const key of ['sslmode', 'ssl', 'sslcert', 'sslkey', 'sslrootcert', 'sslpassword']) {
        parsed.searchParams.delete(key)
      }
      connectionString = parsed.toString()
    } catch (error) {
      if (error instanceof Error && error.message.includes('DATABASE_URL')) throw error
      throw new Error('DATABASE_URL must be a valid PostgreSQL connection URL.')
    }
  }

  const ca = process.env.DATABASE_CA_CERT
  return {
    connectionString,
    ssl: mode === 'disable' ? false : { rejectUnauthorized: true, ...(ca ? { ca } : {}) },
  }
}

const pool =
  global.__shambaPool ??
  new Pool({
    ...getPostgresConfig(),
    max: 10,
  })

if (process.env.NODE_ENV !== 'production') global.__shambaPool = pool

export const db = drizzle(pool, { schema, casing: 'snake_case' })
export { schema }
