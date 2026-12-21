# Phase 02 — Database & Authentication Foundation Audit

**Status:** Audit complete; implementation not started  
**Base:** `main`  
**Audit branch:** `audit/phase-02-database-authentication`  
**Scope:** Existing PostgreSQL/Drizzle access, Better Auth integration, registration/login/session flows, role handling, and migration readiness.

## 1. Executive summary

The repository already contains a functioning legacy authentication and persistence layer inside the Next.js frontend. Better Auth is configured with the Drizzle PostgreSQL adapter; the frontend owns the database pool, schema, session resolution, and server actions. The Express backend is currently independent and exposes health endpoints only.

This means the project is in a transitional state, not yet a fully separated frontend/backend architecture. The existing auth and database implementation must be preserved while a controlled migration is designed. Replacing it wholesale or moving the Better Auth Next.js integration mechanically into Express would risk breaking login, registration, password reset, sessions, and marketplace workflows.

## 2. Current-state inventory

| Area | Verified repository state |
|---|---|
| Authentication provider | Better Auth 1.7.x |
| Auth integration | Next.js route handler at `/api/auth/[...all]`, plus Next.js server actions |
| Database | PostgreSQL through `pg` Pool |
| ORM | Drizzle ORM |
| Current DB owner | `frontend/lib/db/index.ts` |
| Current schema | `frontend/lib/db/schema.ts` |
| Auth configuration | `frontend/lib/auth.ts` |
| Session resolution | `frontend/lib/session.ts` |
| Auth mutations | `frontend/app/actions/auth.ts` |
| Backend DB integration | Not present in Express backend |
| Backend auth middleware | Not present |
| Backend business endpoints | Not present; health endpoints only |
| Shared contracts | Workspace package exists; auth contracts are not yet migrated |

### Existing database model

The inspected Drizzle schema contains Better Auth tables (`user`, `session`, `account`, `verification`) and marketplace persistence models including listings, listing images, purchase requests, orders, order events, messages, favorites, recently viewed records, notifications, and moderation reports.

The user model already includes platform-specific fields such as role, phone, region, district, crops, disabled, and verified. These are live compatibility constraints for any future schema move.

### Existing role behavior

- The supported roles are `farmer`, `buyer`, and `administrator`.
- Public registration explicitly accepts only farmer and buyer.
- The Better Auth user role field is configured with a default of farmer and is not client-input-controlled through Better Auth's additional-field configuration.
- Registration updates the newly created user's role after Better Auth signup.
- Login resolves email or Tanzanian phone number, checks disabled status, and redirects based on the resolved role.
- Session resolution rejects disabled users and unrecognized roles.
- Administrative server actions independently check the administrator role.

These controls exist in the current Next.js server-side implementation. They are not yet implemented as Express middleware or backend service authorization.

## 3. Findings and risks

### P0 — Migration boundary

Authentication and application persistence are still coupled to Next.js. `frontend/lib/auth.ts`, `frontend/lib/db/*`, `frontend/lib/session.ts`, and `frontend/app/actions/*` remain part of the current production behavior. The Express backend does not yet issue or verify sessions.

**Required response:** Keep the current Next.js auth path operational until a replacement backend flow has equivalent behavior and has passed integration tests.

### P1 — Database TLS verification is disabled

The current PostgreSQL pool sets `ssl: { rejectUnauthorized: false }`. This disables certificate verification and can expose the connection to server impersonation in environments where TLS is used.

**Required response:** Make TLS behavior environment-aware and verify certificates in production. Do not blindly enable TLS for local development where the database may not use it.

### P1 — Password reset delivery is not production-ready

The Better Auth configuration currently logs password-reset URLs to application logs because no transactional email provider is connected. Reset requests are deliberately generic to reduce account enumeration, but the delivery channel is not suitable for production.

**Required response:** Integrate a transactional email provider through backend-owned secrets, avoid logging single-use reset tokens/URLs, and test expiry and revocation.

### P1 — Backend session and CSRF design is unresolved

The existing auth integration uses Next.js-specific Better Auth helpers and cookie behavior. The API client sends credentialed requests. The backend CORS configuration allows configured origins, but no backend session verification or CSRF middleware exists.

**Required response:** Decide the deployment topology and cookie domain, SameSite, Secure, HttpOnly, CSRF strategy, origin validation, logout/revocation behavior, and session rotation before moving authentication.

### P1 — Database connection configuration is split

The existing frontend database pool and the backend environment example both reference `DATABASE_URL`, but the backend does not yet own or initialize a database connection. The frontend environment example currently only documents the API base URL.

**Required response:** Introduce one backend-owned database configuration with strict environment validation. Remove frontend database credentials only after all frontend database consumers have migrated.

### P2 — Registration duplicate checks are inefficient

The registration action reads all user identifiers before checking whether the email or phone is already registered. Unique indexes exist, but the pre-check is not a scalable lookup strategy and can race under concurrent requests.

**Required response:** Replace full-table reads with indexed existence queries and rely on database unique constraints as the final authority, mapping constraint violations to safe field errors.

### P2 — Migration tooling is not yet established

The inspected root and frontend package manifests do not define database migration scripts. Standard expected Drizzle configuration and initial migration paths were not found during this focused audit. The schema exists as TypeScript, but a repeatable, versioned migration workflow has not been verified.

**Required response:** Confirm the actual deployed database schema and migration history before generating or applying any migration. Never infer the live schema from TypeScript alone.

### P2 — Data model integrity requires a dedicated review

The current schema contains several domain relationships represented as text identifiers rather than foreign keys (for example, commodity and region references in some marketplace records), and monetary/quantity values use floating-point columns in multiple tables.

**Required response:** Review domain integrity, currency precision, units, deletion behavior, and indexes before designing new migrations. Avoid changing existing column types without a measured data migration and compatibility plan.

## 4. Constraints for implementation

1. Do not delete the current Better Auth routes, auth server actions, session helpers, Drizzle schema, or frontend DB access during the first backend integration step.
2. Do not create a parallel user/session schema without a documented compatibility and migration strategy.
3. Do not expose database credentials in `NEXT_PUBLIC_*` variables.
4. Do not allow public administrator registration.
5. Enforce role and resource ownership checks in the backend, not only in frontend routing.
6. Do not log passwords, session tokens, password-reset tokens, or reset URLs.
7. Do not apply schema changes to a live database without a verified backup, migration plan, and rollback strategy.
8. Preserve existing farmer, buyer, and administrator workflows during incremental migration.

## 5. Proposed Phase 02 implementation sequence

### Step 02.1 — Database foundation
- Establish backend-owned environment validation and PostgreSQL pool lifecycle.
- Move/reuse Drizzle schema under backend ownership without changing deployed table names or semantics.
- Add Drizzle Kit configuration and versioned migrations only after the live schema is reconciled.
- Add database connectivity and readiness checks that report real database status.
- Add tests for connection failure, graceful shutdown, and migration consistency.

### Step 02.2 — Authentication architecture
- Select a backend-compatible Better Auth integration strategy or another explicitly approved session architecture.
- Specify cookie/session/CSRF/CORS behavior for the actual frontend/API deployment topology.
- Preserve existing user IDs, password hashes, account records, and active-session compatibility where technically supported.
- Add backend authentication and authorization middleware.
- Keep public signup limited to farmer and buyer; provision administrators through a controlled process.

### Step 02.3 — Compatibility migration
- Migrate one authentication operation at a time (session lookup, login, logout, registration, password reset).
- Add contract and integration tests before switching each frontend consumer.
- Retain rollback capability until all critical flows pass.
- Only then remove Next.js direct database/auth dependencies.

## 6. Verification performed

This audit inspected the current repository files on `main`, including:

- `frontend/package.json` and `backend/package.json`
- `frontend/lib/auth.ts`
- `frontend/lib/auth-client.ts`
- `frontend/lib/db/index.ts`
- `frontend/lib/db/schema.ts`
- `frontend/lib/session.ts`
- `frontend/lib/roles.ts`
- `frontend/app/api/auth/[...all]/route.ts`
- `frontend/app/actions/auth.ts`
- Registration and login form components
- `backend/src/app.ts`, `backend/src/server.ts`, and backend environment example
- Root package scripts and architecture/integration documentation

This was a source-code audit only. No database credentials or live database connection were available in the inspected repository context. No schema was applied, no user data was changed, and no authentication code was modified.

## 7. Exit criteria before implementation

- [ ] Confirm hosting topology and production frontend/API origins.
- [ ] Obtain/confirm the current PostgreSQL schema and migration history.
- [ ] Confirm database backup and rollback approach.
- [ ] Approve the backend authentication/session architecture.
- [ ] Approve the first implementation slice and compatibility test plan.

**Audit conclusion:** The existing implementation provides substantial functionality worth preserving. Proceed with a staged backend ownership migration; do not perform a destructive auth/database rewrite.
