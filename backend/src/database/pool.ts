import { Pool } from "pg";

let pool: Pool | undefined;

function databaseSslConfig() {
  const mode = process.env.DATABASE_SSL ?? "verify-full";

  if (mode === "disable") {
    if (process.env.NODE_ENV === "production") {
      throw new Error("DATABASE_SSL=disable is not allowed in production.");
    }
    return false;
  }

  if (mode !== "verify-full") {
    throw new Error("DATABASE_SSL must be either verify-full or disable.");
  }

  // PostgreSQL's TLS peer certificate and hostname are verified by default.
  return { rejectUnauthorized: true };
}

export function getDatabasePool(): Pool {
  if (pool) return pool;

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured.");
  }

  let parsed: URL;
  try {
    parsed = new URL(connectionString);
  } catch {
    throw new Error("DATABASE_URL must be a valid PostgreSQL connection URL.");
  }

  if (parsed.protocol !== "postgres:" && parsed.protocol !== "postgresql:") {
    throw new Error("DATABASE_URL must use the postgres or postgresql protocol.");
  }

  pool = new Pool({
    connectionString,
    ssl: databaseSslConfig(),
    max: Number(process.env.DATABASE_POOL_MAX ?? 10),
    connectionTimeoutMillis: 5_000,
    idleTimeoutMillis: 30_000,
    application_name: "agricultural-market-prices-api",
  });

  pool.on("error", () => {
    // Do not log connection strings, credentials, or driver error details.
    console.error("Unexpected idle PostgreSQL client error.");
  });

  return pool;
}

export async function checkDatabaseConnection(): Promise<void> {
  const client = await getDatabasePool().connect();
  try {
    await client.query("SELECT 1");
  } finally {
    client.release();
  }
}

export async function closeDatabasePool(): Promise<void> {
  if (!pool) return;
  const current = pool;
  pool = undefined;
  await current.end();
}
