# Phase 02 — Database & Authentication Foundation Audit

**Status:** Audit complete; implementation not started  
**Branch:** `audit/phase-02-database-auth`  
**Scope:** Existing PostgreSQL, Drizzle, Better Auth, session handling, role enforcement, and frontend-to-backend ownership.

## 1. Executive summary

The repository already contains a working *legacy full-stack implementation* of authentication and marketplace persistence inside the Next.js frontend. Better Auth is configured with a Drizzle PostgreSQL adapter; database schema and direct database access are under `frontend/lib/db`; authentication and marketplace mutations are implemented as Next.js Server Actions.

The Express backend remains a foundation only: it exposes health endpoints and has no database connection, auth module, session middleware, domain routes, or migrations. Therefore, the current workspace is not yet a fully separated frontend/backend system.

**Migration decision:** preserve the current Next.js authentication and marketplace flows until equivalent backend endpoints have been implemented and verified. Do not remove Better Auth, frontend Drizzle access, Server Actions, or their schema during this audit stage.

## 2. Existing implementation discovered

### Authentication
- `frontend/lib/auth.ts` configures Better Auth with the Drizzle adapter and Next.js cookie plugin.
- Email/password sign-up and sign-in are enabled.
- Password policy in Better Auth is 8–128 characters; the registration action additionally requires a letter and a digit.
- Session lifetime is seven days; session update age is one day.
- User attributes include role, phone, region, district, crops, disabled, and verified.
- `frontend/app/api/auth/[...all]/route.ts` exposes Better Auth through Next.js GET/POST handlers.
- `frontend/lib/session.ts` resolves the session, rejects disabled accounts, normalizes roles, and provides role guards.
- `frontend/proxy.ts` is explicitly an optimistic cookie-presence navigation guard; protected server components/actions perform the actual session checks.
- `frontend/app/actions/auth.ts` implements registration, login, password reset, and profile updates.

### Database
- `frontend/lib/db/index.ts` creates a PostgreSQL pool and Drizzle instance.
- `frontend/lib/db/schema.ts` defines Better Auth tables and marketplace tables: users, sessions, accounts, verification, listings, listing images, purchase requests, orders, order events, messages, favorites, recently viewed, notifications, and moderation reports.
- `frontend/scripts/apply-schema.mjs` applies DDL using `CREATE TABLE/INDEX IF NOT EXISTS`; this is a bootstrap script, not a versioned migration history.
- `frontend/.env.example` currently contains only the frontend API base URL. `backend/.env.example` documents `DATABASE_URL`, but the backend does not yet consume it.

### Backend
- `backend/src/app.ts` configures Express, CORS, JSON parsing, health endpoints, 404 and error handling.
- `backend/src/server.ts` starts the HTTP server.
- There is no backend database module or authentication module yet.
- `backend/package.json` already includes Drizzle ORM and `pg`, but those dependencies are not yet wired into runtime code.

## 3. Findings and risks

| ID | Finding | Risk / consequence | Required treatment |
|---|---|---|---|
| F-01 | Database access and business mutations remain in Next.js Server Actions. | Frontend/backend boundary is incomplete; moving UI alone does not move data ownership. | Migrate feature-by-feature to Express; retain old paths until parity is proven. |
| F-02 | No versioned database migration directory/history was found. The current schema script is idempotent DDL. | Reproducibility, controlled upgrades, rollback and environment parity are weak. | Adopt Drizzle Kit migrations under backend ownership after schema reconciliation. |
| F-03 | Registration creates the Better Auth user, then updates role and inserts a notification as separate operations. | Partial account creation is possible if later writes fail; uniqueness pre-checks can race. | Use database constraints and a transaction-compatible registration service; verify Better Auth adapter transaction behavior before choosing implementation. |
| F-04 | The registration action loads all users to check email/phone duplicates. | Unbounded query and race-prone duplicate detection. | Use normalized unique constraints and targeted lookups; catch unique-constraint conflicts safely. |
| F-05 | Backend has no session verification or role authorization middleware. | New REST routes would be unsafe if added without a server-side security boundary. | Implement session resolution and authorization before protected business routes. |
| F-06 | Current password-reset callback only logs the reset URL; no transactional email provider is connected. | Reset flow is not production-ready for real users. | Integrate a transactional email provider and avoid logging sensitive reset URLs in production. |
| F-07 | PostgreSQL pools set `ssl: { rejectUnauthorized: false }`. | TLS certificate validation is disabled, weakening protection against database endpoint impersonation. | Replace with provider-appropriate verified TLS configuration; allow local development configuration explicitly. |
| F-08 | Demo seeder contains fixed demo identities and a hard-coded shared password. | Running it against a real database creates predictable demo accounts and unsafe credentials. | Keep demo seeding development-only, require an explicit environment guard, and never execute against production. |
| F-09 | Market-intelligence price observation tables are absent from the inspected schema. | Core market-price feature cannot yet be persisted through the current database schema. | Design separate market-price observation, source/provenance, unit, market, commodity, and verification records in the domain schema stage. |
| F-10 | Several marketplace relationships (e.g. listing commodity, region, request/order references) are plain text without foreign keys to normalized domain tables. | Referential integrity and data consistency are limited. | Design normalized commodity/market/region references before expanding production data. |

## 4. Important constraints

1. Do not assume the production database is empty or that the current DDL is safe to rerun against it.
2. Do not execute `apply-schema.mjs` or `seed-demo.mjs` against any connected/production database during this phase audit.
3. Do not create a second user/session schema while the Better Auth schema is still authoritative.
4. Do not move or rewrite authentication until cookie domain, SameSite, Secure, CORS, CSRF, session revocation, and deployment topology are decided and tested.
5. Do not expose `DATABASE_URL` or auth secrets through `NEXT_PUBLIC_*` variables.
6. Keep administrator provisioning separate from public farmer/buyer registration.

## 5. Recommended Phase 02 implementation plan

### 02A — Database ownership and migration baseline
- Confirm the actual deployment database provider, TLS requirements, and whether existing data must be preserved.
- Reconcile Drizzle schema with existing DDL and deployed database state without applying destructive changes.
- Move schema ownership to `backend/src/database` only after a parity check.
- Configure Drizzle Kit and generate an initial baseline migration from the reconciled schema.
- Add migration status/check commands and document backup/restore expectations.
- Introduce explicit environment validation and safe pool configuration.

### 02B — Authentication architecture and security design
- Decide whether to keep Better Auth as the auth engine and integrate its server-side session verification into Express, or replace it only if a documented blocker exists.
- Define session cookie name, domain, path, HttpOnly, Secure, SameSite, expiry, and revocation behavior for the intended frontend/API domains.
- Define CSRF strategy for cookie-authenticated state-changing requests.
- Define CORS allowlist and trusted-origin policy from actual deployment URLs.
- Preserve role values: `farmer`, `buyer`, `administrator`; public registration must only permit farmer/buyer.
- Define administrator provisioning and account disable/re-enable behavior.
- Define password reset delivery and avoid account enumeration.

### 02C — Backend authentication foundation
- Implement backend configuration, database connection, and readiness checks that test the real database.
- Implement auth/session endpoints or a supported Better Auth integration, with consistent API contracts.
- Implement authentication, role authorization, disabled-account checks, and resource-ownership middleware.
- Add rate limiting and security logging with secrets/passwords/tokens redacted.
- Add tests for registration, duplicate email/phone, login, logout, session expiry/revocation, disabled accounts, role boundaries, CSRF, CORS, and password reset.

### 02D — Incremental frontend transition
- Migrate one auth flow at a time while preserving current screens and redirects.
- Verify farmer and buyer role redirects and administrator access restrictions.
- Keep a rollback path until the new API flow passes integration and end-to-end tests.
- Only then retire legacy Next.js direct database/auth access.

## 6. Acceptance criteria

- [ ] A versioned, reproducible migration baseline exists and matches the approved schema.
- [ ] Backend connects to PostgreSQL using verified TLS configuration appropriate to the provider.
- [ ] Readiness reports database connectivity accurately (not a placeholder).
- [ ] No production code path in the frontend accesses PostgreSQL directly after migration is complete.
- [ ] Session verification and role/resource authorization are enforced server-side in Express.
- [ ] Public registration cannot create administrator accounts.
- [ ] Disabled users cannot use existing or newly issued sessions.
- [ ] Login, logout, password reset, expiry, revocation, CSRF and CORS tests pass.
- [ ] Existing farmer, buyer, and administrator journeys remain functional.
- [ ] No demo seed credentials or test fixtures are applied to production.

## 7. Audit verification

- Repository source files and workspace directories were inspected through GitHub.
- This was a read-only audit. No database was contacted, no migrations were run, no seed script was executed, and no application source behavior was changed.
- Automated tests were not run as part of this documentation-only audit.
- Phase 01 CI remains the last verified build/runtime baseline; it does not verify database integration or authentication.

## 8. Approval gate

This document completes the Phase 02 audit and proposes the implementation sequence. **Implementation is intentionally not started** until the user approves the Phase 02 plan. The first implementation change should be the database/migration baseline, after confirming the deployment database and data-preservation requirements.
