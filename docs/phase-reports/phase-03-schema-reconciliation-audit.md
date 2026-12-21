# Phase 03 — Database Schema Reconciliation & Migration Readiness Audit

**Status:** Read-only repository audit complete; live database introspection pending  
**Branch:** `audit/phase-03-schema-reconciliation`  
**Base commit:** `870b6a6a561b4ff7320443af127d85eda8a0ce2b`  
**Scope:** Existing Drizzle schema, legacy SQL bootstrap, backend PostgreSQL modules, workspace dependencies, and migration readiness.

## 1. Executive summary

The current authoritative application schema is still defined in `frontend/lib/db/schema.ts`, and the Next.js application continues to use Better Auth with the Drizzle PostgreSQL adapter. The backend can connect to PostgreSQL for readiness checks, but it does not yet own a Drizzle schema or a versioned migration history.

The repository contains a legacy SQL bootstrap at `frontend/scripts/apply-schema.mjs`. It duplicates the current schema in handwritten DDL, uses `rejectUnauthorized: false`, and has no environment safety guard. It must not be used against Neon or any shared/production database.

The Drizzle definitions and bootstrap DDL appear broadly aligned for the inspected tables and columns, but this is only a source-to-source comparison. It does not prove that the actual Neon database matches either representation.

**Decision:** do not generate or apply a production baseline migration yet. First obtain a safe, read-only schema inventory from the actual Neon database and compare it with the current Drizzle definitions. No database was contacted and no data or schema was changed during this audit.

## 2. Existing schema inventory

The current Drizzle schema defines 14 tables:

| Area | Tables |
|---|---|
| Better Auth | `user`, `session`, `account`, `verification` |
| Marketplace | `listing`, `listing_image`, `purchase_request`, `order`, `order_event`, `message`, `favorite`, `recently_viewed`, `notification`, `moderation_report` |

Important current characteristics:

- Better Auth remains the authentication authority; its user/session/account/verification tables must not be duplicated.
- The user record contains role, phone, region, district, crops, disabled and verified fields.
- Marketplace entities reference users through foreign keys in several places.
- Commodity, market, region and district references are mostly plain text identifiers rather than normalized foreign-key relationships.
- Order request/listing references and some message/moderation listing references are also plain text without foreign keys.
- Crop selections are stored as JSON text in the user row.
- Quantity and price fields use PostgreSQL `double precision`; monetary values should be reviewed for exact decimal representation before introducing financial calculations or new writes.
- Several role/status/type values are unconstrained text fields.
- Timestamps are currently declared without time zone in the Drizzle schema and bootstrap DDL. A future timezone policy must be explicit and must not silently alter existing columns.

There are no market-price observation, market/source provenance, verification-history, commodity catalogue, or normalized market-location tables in the current schema. These are required domain areas for the platform, but should be designed as additive domain migrations rather than mixed into an unsafe rewrite of existing tables.

## 3. Source-to-source schema comparison

Inspected sources:

- `frontend/lib/db/schema.ts`
- `frontend/scripts/apply-schema.mjs`

The table/column definitions and most index/foreign-key declarations appear broadly aligned between these two sources. However:

1. The SQL bootstrap is a second manually maintained schema representation and can drift from Drizzle.
2. `CREATE TABLE IF NOT EXISTS` does not reconcile an existing table with changed columns, types, constraints or indexes. It can report success while leaving an incompatible schema untouched.
3. The script executes DDL statements sequentially without a versioned migration ledger.
4. The script's PostgreSQL client disables certificate verification.
5. The script has no explicit production/shared-database rejection guard.
6. Its local environment loader checks `.env.development.local`, while the documented current local setup uses `frontend/.env.local`; relying on implicit loading is therefore unsafe and confusing.

**Required treatment:** freeze this bootstrap from shared/live use. Do not treat its idempotency comment as a safety guarantee. Retire it only after an approved, versioned migration workflow has replaced its legitimate local-development purpose.

## 4. Backend ownership and duplicate database modules

The backend currently has two overlapping pool implementations:

- `backend/src/database.ts` — imported by `backend/src/modules/health/health.routes.ts` and used by readiness.
- `backend/src/database/pool.ts` — a second pool implementation with similar responsibilities.

The active `database.ts` includes bounded pool-size validation, strips connection-string SSL parameters before applying the explicit TLS policy, and supports an optional CA certificate. The nested `pool.ts` does not have equivalent validation and appears unused in the inspected source tree.

Do not delete or consolidate files until a full repository reference search confirms there are no consumers. Once confirmed, keep one canonical backend database module and expose a single Drizzle database client from that module.

The backend currently has no Drizzle schema file, Drizzle Kit dependency/configuration, migration directory, or migration status command. The root workspace and backend scripts also do not expose migration commands.

## 5. Environment and database evidence

The repository documents:

- Neon pooled `DATABASE_URL` for runtime traffic.
- Neon direct `DATABASE_URL_UNPOOLED` reserved for future migration operations.
- Verified TLS by default.
- Local PostgreSQL through Docker Compose for independent developer environments.

The repository configuration is not proof of a successful Neon connection. No Neon credentials were available to this audit, and no connection attempt was made. The actual Neon database name, schema, migration history, table contents, indexes, constraints, extensions and backup state remain unknown.

The CI PostgreSQL service is disposable test infrastructure. It cannot establish that the shared Neon database has the same schema or contains no user data.

## 6. Migration architecture recommendation

Adopt one canonical schema source and one migration owner without breaking the legacy frontend:

1. Keep Better Auth and the existing frontend database access operational until equivalent backend authentication/session behavior has passed integration tests.
2. Establish a shared database-schema package (for example, `packages/database`) so the frontend Better Auth adapter and backend migration tooling import the same table definitions rather than maintaining duplicate schemas.
3. Make the backend the owner of versioned migrations and runtime domain database access.
4. Use Drizzle Kit with committed SQL migrations and a migration journal. Do not use schema push as a production deployment mechanism.
5. Keep Neon runtime traffic on the pooled URL. Use the direct URL for migration operations that require a stable session, after the migration workflow is tested.
6. Separate schema inspection, migration generation, migration review, and migration application into distinct steps.
7. Add a backup/restore and rollback plan before any shared database write.
8. Introduce new domain tables additively. Do not rename/drop/retype existing columns until data mapping, compatibility, and rollback are demonstrated.

A baseline migration for an existing database must be handled as a controlled adoption: inspect the live schema, compare it to the canonical schema, resolve drift, then establish migration history without replaying table-creation DDL over existing data. The exact Drizzle baseline procedure must be validated against the installed Drizzle Kit version before use.

## 7. Required read-only Neon inspection

Before generating the baseline, obtain and record the following from the intended Neon database using a read-only database role or a temporary role with only catalog/metadata access:

- Current database and schema names.
- Existing tables, columns, data types, nullability and defaults.
- Primary keys, unique constraints, foreign keys and indexes.
- Existing migration/journal tables, if any.
- Installed extensions.
- Approximate row counts for application tables (catalog estimates only; avoid full table scans on a live database).
- Whether expected Better Auth and marketplace tables exist.
- Whether there are unexpected tables or schema objects not represented in the repository.
- Backup/restore readiness and confirmation of the intended Neon branch/environment.

Do not retrieve user records, password hashes, session tokens, verification values, or other application data for this structural audit. Do not place credentials in chat, GitHub issues, commits, CI logs, or source files.

If a read-only role cannot be provisioned, use Neon Console's schema/catalog views or a locally executed, reviewed catalog-only SQL script. The connection string must remain in the user's local/deployment secret store.

## 8. Findings and risk register

| ID | Finding | Risk | Required action |
|---|---|---|---|
| S-01 | Live Neon schema has not been introspected. | A code-generated baseline may conflict with real tables or data. | Perform catalog-only inspection before migration generation. |
| S-02 | No versioned migration system exists. | Schema changes are not reproducible or auditable. | Adopt Drizzle Kit and committed migrations after reconciliation. |
| S-03 | Legacy bootstrap duplicates schema DDL and disables TLS verification. | Schema drift and unsafe use against remote databases. | Freeze shared use; replace with guarded migration workflow. |
| S-04 | Frontend remains the canonical schema consumer. | Moving backend ownership directly can break Better Auth. | Share schema definitions and migrate incrementally. |
| S-05 | Two backend pool implementations exist. | Configuration drift and future maintenance errors. | Confirm references, then consolidate safely. |
| S-06 | Financial fields use floating-point types. | Decimal monetary calculations can produce representation errors. | Decide precision/scale and migration strategy before new financial writes. |
| S-07 | Market-intelligence domain tables are absent. | Core price-observation workflows cannot be persisted. | Design additive commodity/market/price/source/verification schema. |
| S-08 | Several domain references are not foreign-key constrained. | Orphaned or inconsistent records are possible. | Normalize relationships after data profiling and compatibility planning. |
| S-09 | Timestamp columns are without time zone. | Cross-region and audit-time interpretation can be ambiguous. | Define UTC storage and API serialization policy before altering existing data. |

## 9. Verification performed

- Read the current GitHub `main` source files and directory listings.
- Compared the current Drizzle schema with the legacy SQL bootstrap at source level.
- Confirmed the active readiness route imports `backend/src/database.ts`.
- Confirmed the backend source tree contains a second nested pool module.
- Confirmed no Drizzle Kit dependency/configuration or migration directory is present in the inspected workspace paths.
- No database connection, SQL query, migration, schema write, seed operation, or production deployment was performed.
- No application code was changed.
- Automated tests/builds were not run as part of this read-only audit.

## 10. Approval gate and next phase

This audit is complete. The next implementation phase should be limited to migration-tooling preparation and safe schema ownership, but must not apply migrations to Neon until the read-only database inventory is reviewed and the backup/data-preservation state is confirmed.

**Required evidence before any Neon migration:**
- Read-only schema inventory.
- Reviewed source-to-live drift report.
- Confirmed backup/restore procedure.
- Approved canonical schema ownership.
- Tested migration plan on a disposable PostgreSQL database.
- Explicit approval for the specific Neon migration.

Until those conditions are met, keep the current Better Auth and frontend database path intact and do not run `frontend/scripts/apply-schema.mjs` or `frontend/scripts/seed-demo.mjs` against Neon/shared testing or production.
