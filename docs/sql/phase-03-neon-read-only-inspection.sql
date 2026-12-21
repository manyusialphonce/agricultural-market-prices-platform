-- Phase 03: read-only PostgreSQL/Neon schema inventory.
-- Purpose: inspect database structure only; never reads application row contents.
-- Run in the intended Neon branch/database using a read-only role.
-- The transaction is explicitly read-only and is rolled back at the end.

BEGIN TRANSACTION READ ONLY;

-- 1. Confirm the target database, schema, user, server version and read-only mode.
SELECT
  current_database() AS database_name,
  current_schema() AS current_schema,
  current_user AS inspection_role,
  current_setting('server_version') AS postgres_version,
  current_setting('transaction_read_only') AS transaction_read_only;

-- 2. List non-system schemas.
SELECT schema_name
FROM information_schema.schemata
WHERE schema_name NOT IN ('information_schema')
  AND schema_name NOT LIKE 'pg_%'
ORDER BY schema_name;

-- 3. List application tables and approximate row counts.
-- n_live_tup is a planner/statistics estimate, not an exact COUNT(*).
SELECT
  schemaname AS schema_name,
  relname AS table_name,
  n_live_tup AS estimated_live_rows,
  n_dead_tup AS estimated_dead_rows
FROM pg_stat_user_tables
ORDER BY schemaname, relname;

-- 4. List columns, types, nullability, defaults and generated/identity metadata.
SELECT
  c.table_schema,
  c.table_name,
  c.ordinal_position,
  c.column_name,
  c.data_type,
  c.udt_name,
  c.is_nullable,
  c.column_default,
  c.is_identity,
  c.identity_generation,
  c.is_generated,
  c.generation_expression
FROM information_schema.columns AS c
WHERE c.table_schema NOT IN ('information_schema')
  AND c.table_schema NOT LIKE 'pg_%'
ORDER BY c.table_schema, c.table_name, c.ordinal_position;

-- 5. List primary keys, unique constraints, foreign keys and check constraints.
SELECT
  tc.table_schema,
  tc.table_name,
  tc.constraint_name,
  tc.constraint_type,
  kcu.column_name,
  ccu.table_schema AS referenced_schema,
  ccu.table_name AS referenced_table,
  ccu.column_name AS referenced_column,
  rc.update_rule,
  rc.delete_rule,
  cc.check_clause
FROM information_schema.table_constraints AS tc
LEFT JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_catalog = kcu.constraint_catalog
 AND tc.constraint_schema = kcu.constraint_schema
 AND tc.constraint_name = kcu.constraint_name
 AND tc.table_schema = kcu.table_schema
 AND tc.table_name = kcu.table_name
LEFT JOIN information_schema.constraint_column_usage AS ccu
  ON tc.constraint_catalog = ccu.constraint_catalog
 AND tc.constraint_schema = ccu.constraint_schema
 AND tc.constraint_name = ccu.constraint_name
LEFT JOIN information_schema.referential_constraints AS rc
  ON tc.constraint_catalog = rc.constraint_catalog
 AND tc.constraint_schema = rc.constraint_schema
 AND tc.constraint_name = rc.constraint_name
LEFT JOIN information_schema.check_constraints AS cc
  ON tc.constraint_catalog = cc.constraint_catalog
 AND tc.constraint_schema = cc.constraint_schema
 AND tc.constraint_name = cc.constraint_name
WHERE tc.table_schema NOT IN ('information_schema')
  AND tc.table_schema NOT LIKE 'pg_%'
ORDER BY tc.table_schema, tc.table_name, tc.constraint_type, tc.constraint_name, kcu.ordinal_position;

-- 6. List indexes, including definitions and validity.
SELECT
  schemaname AS schema_name,
  tablename AS table_name,
  indexname AS index_name,
  indexdef AS index_definition
FROM pg_indexes
WHERE schemaname NOT IN ('information_schema')
  AND schemaname NOT LIKE 'pg_%'
ORDER BY schemaname, tablename, indexname;

-- 7. List installed extensions.
SELECT
  e.extname AS extension_name,
  e.extversion AS extension_version,
  n.nspname AS extension_schema
FROM pg_extension AS e
JOIN pg_namespace AS n ON n.oid = e.extnamespace
ORDER BY e.extname;

-- 8. Detect common migration-ledger tables without reading their contents.
SELECT
  table_schema,
  table_name
FROM information_schema.tables
WHERE table_schema NOT IN ('information_schema')
  AND table_schema NOT LIKE 'pg_%'
  AND (
    table_name ILIKE '%drizzle%'
    OR table_name ILIKE '%migration%'
    OR table_name = '_prisma_migrations'
  )
ORDER BY table_schema, table_name;

-- 9. Confirm the inspection role's basic database/schema/table privileges.
SELECT
  current_user AS inspection_role,
  has_database_privilege(current_user, current_database(), 'CONNECT') AS can_connect,
  has_schema_privilege(current_user, 'public', 'USAGE') AS public_schema_usage,
  has_schema_privilege(current_user, 'public', 'CREATE') AS public_schema_create;

ROLLBACK;
