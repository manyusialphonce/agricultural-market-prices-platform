# Phase 02 — Database Readiness Implementation

**Status:** Backend PostgreSQL connectivity implemented; migration/auth cutover remains blocked on deployment facts.  
**Branch:** `implementation/phase-02-database-readiness`

## Delivered in this increment

- Added a backend-owned PostgreSQL pool in `backend/src/database.ts`.
- Added PostgreSQL URL validation and bounded connection settings.
- Enabled verified TLS by default (`DATABASE_SSL=verify-full`), with optional private CA support through server-only `DATABASE_CA_CERT`.
- Stripped connection-string SSL flags that could override the backend's explicit TLS policy and validated pool size bounds.
- Explicitly prohibited `DATABASE_SSL=disable` when `NODE_ENV=production`.
- Added a real readiness probe that executes `SELECT 1` and returns HTTP 503 when the database is missing or unavailable.
- Updated the backend environment example with database/TLS settings.
- Replaced the registration action's unbounded all-users scan with indexed email and phone lookups.
- Removed sensitive auth error detail from application logs and stopped logging password-reset URLs/tokens.
- Updated CI to start a disposable PostgreSQL 16 service and exercise the backend readiness endpoint against it.
- Preserved the existing frontend Better Auth and Drizzle implementation; no user/session schema was duplicated and no live data was modified.

## Verification

The GitHub Actions workflow is configured to:
1. Install the workspace from the frozen lockfile.
2. Typecheck and build the backend.
3. Start PostgreSQL 16 as an isolated CI service.
4. Start the API with the CI-only local database TLS override.
5. Verify liveness, database-backed readiness and CORS preflight.
6. Assert production configuration rejects disabled database TLS.
7. Build the frontend.

**CI status:** The final implementation commit (`802b20d40c1826117679687a69b2167d6a3edc6d`) passed GitHub Actions run [50836664434](https://github.com/manyusialphonce/agricultural-market-prices-platform/actions/runs/50836664434), including frozen workspace install, backend typecheck/build, production TLS guard, PostgreSQL-backed readiness/CORS smoke tests, and frontend production build.

## Not changed / not claimed

- No database was contacted outside the disposable CI service.
- No production schema was applied, altered, or migrated.
- The legacy `frontend/lib/db` access and Better Auth integration remain active.
- No Drizzle migration baseline has been generated or applied.
- No backend authentication/session endpoints have been exposed.
- No transactional email provider has been configured.
- Farmer, buyer and administrator end-to-end auth journeys have not been revalidated in this increment.

## Neon deployment configuration

The database provider is confirmed as Neon. API runtime should use the pooled connection URL (hostname contains `-pooler`); schema migrations should use a separate direct connection URL (hostname without `-pooler`). Both remain server-only secrets. The backend TLS policy verifies certificates and hostnames by default. Do not share credentials in chat, commits, or pull-request comments.

## Required deployment decision before schema/auth cutover

Neon is confirmed as the provider, but the repository does not establish the exact Neon project/branch, deployment environment, current production data state, or frontend/API origins. Before the next migration step, confirm:

- Neon project/branch and deployment environment (preview/staging/production); confirm whether preview and production use separate Neon branches.
- Whether existing users, sessions, listings, requests, orders or other records must be preserved (assume yes until explicitly confirmed otherwise).
- Provider TLS requirements and CA chain; supply its CA through server-only `DATABASE_CA_CERT` if required.
- Which frontend and API origins will be used in production.

Until those facts are known, do not run the legacy `frontend/scripts/apply-schema.mjs`, the demo seeder, or any migration against a real database. Keep legacy auth/database code in place until backend parity and rollback are proven.

## Next implementation sequence

1. Reconcile the live schema with the Drizzle schema using read-only inspection and a backup.
2. Establish a versioned migration baseline without dropping or recreating existing tables.
3. Choose and implement the Better Auth-to-Express session integration and cookie/CSRF/CORS policy.
4. Add backend session, role and resource-ownership authorization with tests.
5. Migrate frontend flows incrementally, then remove frontend direct DB access only after parity checks.
