/**
 * Applies the ShambaPulse database schema (auth + marketplace tables).
 * Idempotent: every statement uses IF NOT EXISTS.
 *
 * Usage: node scripts/apply-schema.mjs
 */
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Pool } from 'pg'

const here = dirname(fileURLToPath(import.meta.url))

function loadEnv() {
  if (process.env.DATABASE_URL) return
  try {
    const raw = readFileSync(resolve(here, '../.env.development.local'), 'utf8')
    for (const line of raw.split('\n')) {
      const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/)
      if (!match) continue
      const value = match[2].replace(/^['"]|['"]$/g, '')
      if (!process.env[match[1]]) process.env[match[1]] = value
    }
  } catch {
    /* no local env file */
  }
}

const STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS "user" (
    id text PRIMARY KEY,
    name text NOT NULL,
    email text NOT NULL,
    email_verified boolean NOT NULL DEFAULT false,
    image text,
    role text NOT NULL DEFAULT 'farmer',
    phone text NOT NULL,
    region_id text,
    district text,
    crops text NOT NULL DEFAULT '[]',
    disabled boolean NOT NULL DEFAULT false,
    verified boolean NOT NULL DEFAULT false,
    created_at timestamp NOT NULL DEFAULT now(),
    updated_at timestamp NOT NULL DEFAULT now()
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS user_email_unique ON "user" (email)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS user_phone_unique ON "user" (phone)`,
  `CREATE TABLE IF NOT EXISTS session (
    id text PRIMARY KEY,
    expires_at timestamp NOT NULL,
    token text NOT NULL,
    ip_address text,
    user_agent text,
    user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
    created_at timestamp NOT NULL DEFAULT now(),
    updated_at timestamp NOT NULL DEFAULT now()
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS session_token_unique ON session (token)`,
  `CREATE INDEX IF NOT EXISTS session_user_id_idx ON session (user_id)`,
  `CREATE TABLE IF NOT EXISTS account (
    id text PRIMARY KEY,
    account_id text NOT NULL,
    provider_id text NOT NULL,
    user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
    access_token text,
    refresh_token text,
    id_token text,
    access_token_expires_at timestamp,
    refresh_token_expires_at timestamp,
    scope text,
    password text,
    created_at timestamp NOT NULL DEFAULT now(),
    updated_at timestamp NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS account_user_id_idx ON account (user_id)`,
  `CREATE TABLE IF NOT EXISTS verification (
    id text PRIMARY KEY,
    identifier text NOT NULL,
    value text NOT NULL,
    expires_at timestamp NOT NULL,
    created_at timestamp NOT NULL DEFAULT now(),
    updated_at timestamp NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS listing (
    id text PRIMARY KEY,
    farmer_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
    commodity_id text NOT NULL,
    title text NOT NULL,
    description text NOT NULL,
    quantity double precision NOT NULL,
    unit text NOT NULL,
    price_per_unit double precision NOT NULL,
    min_order_qty double precision NOT NULL DEFAULT 1,
    region_id text NOT NULL,
    district text NOT NULL,
    location text,
    status text NOT NULL DEFAULT 'pending',
    rejection_reason text,
    views integer NOT NULL DEFAULT 0,
    created_at timestamp NOT NULL DEFAULT now(),
    updated_at timestamp NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS listing_status_idx ON listing (status)`,
  `CREATE INDEX IF NOT EXISTS listing_farmer_idx ON listing (farmer_id)`,
  `CREATE TABLE IF NOT EXISTS listing_image (
    id text PRIMARY KEY,
    listing_id text NOT NULL REFERENCES listing(id) ON DELETE CASCADE,
    url text NOT NULL,
    sort integer NOT NULL DEFAULT 0,
    created_at timestamp NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS listing_image_listing_idx ON listing_image (listing_id)`,
  `CREATE TABLE IF NOT EXISTS purchase_request (
    id text PRIMARY KEY,
    reference text NOT NULL,
    listing_id text NOT NULL REFERENCES listing(id) ON DELETE CASCADE,
    buyer_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
    farmer_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
    commodity_id text NOT NULL,
    quantity double precision NOT NULL,
    unit text NOT NULL,
    offered_price double precision NOT NULL,
    delivery_method text NOT NULL DEFAULT 'collection',
    delivery_note text,
    message text,
    status text NOT NULL DEFAULT 'pending',
    counter_price double precision,
    counter_quantity double precision,
    counter_note text,
    countered_by text,
    responded_at timestamp,
    created_at timestamp NOT NULL DEFAULT now(),
    updated_at timestamp NOT NULL DEFAULT now()
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS purchase_request_reference_unique ON purchase_request (reference)`,
  `CREATE INDEX IF NOT EXISTS purchase_request_buyer_idx ON purchase_request (buyer_id)`,
  `CREATE INDEX IF NOT EXISTS purchase_request_farmer_idx ON purchase_request (farmer_id)`,
  `CREATE TABLE IF NOT EXISTS "order" (
    id text PRIMARY KEY,
    reference text NOT NULL,
    request_id text,
    listing_id text,
    buyer_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
    farmer_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
    commodity_id text NOT NULL,
    quantity double precision NOT NULL,
    unit text NOT NULL,
    unit_price double precision NOT NULL,
    total double precision NOT NULL,
    delivery_method text NOT NULL DEFAULT 'collection',
    delivery_note text,
    status text NOT NULL DEFAULT 'accepted',
    created_at timestamp NOT NULL DEFAULT now(),
    updated_at timestamp NOT NULL DEFAULT now(),
    completed_at timestamp
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS order_reference_unique ON "order" (reference)`,
  `CREATE INDEX IF NOT EXISTS order_buyer_idx ON "order" (buyer_id)`,
  `CREATE INDEX IF NOT EXISTS order_farmer_idx ON "order" (farmer_id)`,
  `CREATE TABLE IF NOT EXISTS order_event (
    id text PRIMARY KEY,
    order_id text NOT NULL REFERENCES "order"(id) ON DELETE CASCADE,
    status text NOT NULL,
    title text NOT NULL,
    note text,
    actor_role text,
    created_at timestamp NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS order_event_order_idx ON order_event (order_id)`,
  `CREATE TABLE IF NOT EXISTS message (
    id text PRIMARY KEY,
    thread_key text NOT NULL,
    listing_id text,
    sender_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
    recipient_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
    sender_role text NOT NULL,
    body text NOT NULL,
    read_at timestamp,
    created_at timestamp NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS message_thread_idx ON message (thread_key)`,
  `CREATE INDEX IF NOT EXISTS message_recipient_idx ON message (recipient_id)`,
  `CREATE TABLE IF NOT EXISTS favorite (
    user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
    listing_id text NOT NULL REFERENCES listing(id) ON DELETE CASCADE,
    created_at timestamp NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, listing_id)
  )`,
  `CREATE TABLE IF NOT EXISTS recently_viewed (
    user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
    listing_id text NOT NULL REFERENCES listing(id) ON DELETE CASCADE,
    viewed_at timestamp NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, listing_id)
  )`,
  `CREATE TABLE IF NOT EXISTS notification (
    id text PRIMARY KEY,
    user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
    kind text NOT NULL DEFAULT 'marketplace',
    title text NOT NULL,
    body text NOT NULL,
    href text,
    read boolean NOT NULL DEFAULT false,
    created_at timestamp NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS notification_user_idx ON notification (user_id)`,
  `CREATE TABLE IF NOT EXISTS moderation_report (
    id text PRIMARY KEY,
    reporter_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
    listing_id text,
    subject text NOT NULL,
    reason text NOT NULL,
    details text,
    status text NOT NULL DEFAULT 'open',
    resolution_note text,
    created_at timestamp NOT NULL DEFAULT now(),
    updated_at timestamp NOT NULL DEFAULT now()
  )`,
]

loadEnv()

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
})

try {
  for (const statement of STATEMENTS) {
    await pool.query(statement)
  }
  console.log(`Schema applied: ${STATEMENTS.length} statements`)
} finally {
  await pool.end()
}
