import { Pool } from "pg";

let pool: Pool | undefined;

function databaseSslConfig() {
  const mode = process.env.DATABASE_SSL ?? "verify-full";
  if (mode === "disable") {
    if (process.env.NODE_ENV === "production") throw new Error("DATABASE_SSL=disable is not allowed in production.");
    return false;
  }
  if (mode !== "verify-full") throw new Error("DATABASE_SSL must be either verify-full or disable.");
  const ca = process.env.DATABASE_CA_CERT;
  return { rejectUnauthorized: true, ...(ca ? { ca } : {}) };
}

export function getDatabasePool(): Pool {
  if (pool) return pool;
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not configured.");
  let parsed: URL;
  try { parsed = new URL(connectionString); } catch { throw new Error("DATABASE_URL must be a valid PostgreSQL connection URL."); }
  if (parsed.protocol !== "postgres:" && parsed.protocol !== "postgresql:") {
    throw new Error("DATABASE_URL must use the postgres or postgresql protocol.");
  }

  // Connection-string SSL flags can override node-postgres' explicit TLS
  // object. Strip them so the verified TLS policy below remains authoritative.
  for (const key of ["sslmode", "ssl", "sslcert", "sslkey", "sslrootcert", "sslpassword"]) {
    parsed.searchParams.delete(key);
  }

  const max = Number(process.env.DATABASE_POOL_MAX ?? 10);
  if (!Number.isInteger(max) || max < 1 || max > 50) {
    throw new Error("DATABASE_POOL_MAX must be an integer between 1 and 50.");
  }

  pool = new Pool({
    connectionString: parsed.toString(),
    ssl: databaseSslConfig(),
    max,
    connectionTimeoutMillis: 5_000,
    idleTimeoutMillis: 30_000,
    application_name: "agricultural-market-prices-api",
  });
  pool.on("error", () => console.error("Unexpected idle PostgreSQL client error."));
  return pool;
}

export async function checkDatabaseConnection(): Promise<void> {
  const client = await getDatabasePool().connect();
  try { await client.query("SELECT 1"); } finally { client.release(); }
}

export async function closeDatabasePool(): Promise<void> {
  if (!pool) return;
  const current = pool;
  pool = undefined;
  await current.end();
}
