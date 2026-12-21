import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema'

declare global {
  // eslint-disable-next-line no-var
  var __shambaPool: Pool | undefined
}

const pool =
  global.__shambaPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
    ssl: { rejectUnauthorized: false },
  })

if (process.env.NODE_ENV !== 'production') global.__shambaPool = pool

export const db = drizzle(pool, { schema, casing: 'snake_case' })
export { schema }
