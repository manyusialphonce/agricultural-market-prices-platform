# Backend API

The backend is a separately deployable Node.js + TypeScript REST API built with Express.

## Current foundation

Implemented:
- Express application and HTTP server entry point.
- Environment loading with dotenv.
- Explicit CORS allow-list from `FRONTEND_ORIGIN`.
- JSON request parsing with a 1 MB body limit.
- `GET /api/v1/health` liveness endpoint.
- `GET /api/v1/health/ready` readiness endpoint backed by a real PostgreSQL `SELECT 1`.
- PostgreSQL connection pool with verified TLS by default and bounded pool configuration.
- TypeScript build and type-check scripts.
- Shared API contract package at `packages/contracts`.

Not implemented yet:
- Authentication/session issuance and authorization middleware.
- Domain REST endpoints for users, commodities, markets, price observations, listings and orders.
- Versioned database migrations and backend integration tests.

The existing Next.js application still contains legacy Server Actions, Better Auth integration and direct Drizzle database access. These are intentionally retained during the transition and must be migrated feature by feature. Do not treat the backend foundation as a completed production API.

## Planned modules

- `auth`: registration, login, sessions, password reset and role enforcement
- `users`: farmer, buyer, administrator and data-collector profiles
- `commodities`: commodity catalogue and units
- `markets`: regions, districts and market locations
- `market-prices`: observations, sources, submissions and verification
- `listings`: farmer produce listings and moderation
- `purchase-requests`: buyer requests and negotiation
- `orders`: order lifecycle and transaction-safe quantity updates
- `notifications`: in-app notifications
- `reports`: administrative and operational reporting

## Local setup

For a complete local PostgreSQL + application setup, follow [Local Development](../docs/local-development.md).

At a minimum:
1. Copy `.env.example` to `.env`.
2. Set `DATABASE_URL` to the PostgreSQL instance you intend to use.
3. Set `DATABASE_SSL=disable` only when connecting to a local development database.
4. Install workspace dependencies from the repository root.
5. Run `pnpm dev:backend`.

## PostgreSQL configuration

The API reads its server-only `DATABASE_URL`. TLS certificate and hostname verification are enabled by default using `DATABASE_SSL=verify-full`.

- Use `verify-full` for Neon and other remote/managed PostgreSQL services.
- Use `disable` only for local PostgreSQL development or isolated CI.
- The backend rejects `DATABASE_SSL=disable` when `NODE_ENV=production`.
- Optional `DATABASE_CA_CERT` can provide a private CA certificate.
- `GET /api/v1/health` reports process liveness.
- `GET /api/v1/health/ready` performs a real PostgreSQL `SELECT 1` and returns HTTP 503 if the database is not configured or unavailable.

## Neon PostgreSQL live testing

For the shared live-testing environment, configure server-only secrets:

- `DATABASE_URL`: Neon **pooled** connection string (hostname includes `-pooler`) for API runtime traffic.
- `DATABASE_URL_UNPOOLED`: Neon **direct** connection string (hostname does not contain `-pooler`), reserved for schema migrations and operations requiring a stable PostgreSQL session.

Use the connection strings from Neon Console → Connect. Keep TLS certificate and hostname verification enabled. Do not put either URL in a `NEXT_PUBLIC_*` variable, commit it, or paste credentials into issues/PRs.

## Database safety

The local Docker Compose database is disposable development infrastructure and is separate from Neon. Each developer's local database is independent. Never point local setup scripts at the shared Neon database unless the operation has been explicitly reviewed and approved.

The frontend's legacy Better Auth/Drizzle integration remains authoritative until a schema-preserving migration and backend authentication parity are implemented and verified. Do not run the legacy schema bootstrap or demo seed against a production/shared database. Do not assume the current backend has domain migrations or a complete production API.

See [Target Architecture](../docs/architecture/target-architecture.md) and [Frontend–Backend Integration Guide](../docs/api-integration.md).

## Vercel runtime

- Vercel uses `src/index.ts`, which exports the existing Express application as a Node.js Function.
- Local development continues to use `src/server.ts` and `pnpm dev:backend`.
- Do not call `app.listen()` from the Vercel entrypoint. `src/server.ts` remains the local listener.

The separate Vercel API project should use Root Directory `backend`, Framework Preset `Express`, Node.js 22.x, and keep files outside the root directory enabled for the root pnpm workspace and lockfile. Configure `DATABASE_URL`, `DATABASE_SSL=verify-full`, `DATABASE_POOL_MAX=3`, `FRONTEND_ORIGIN`, and `NODE_ENV=production` as server-side variables.
