# Backend API

The backend is a Node.js + TypeScript REST API built with Express.

## Current foundation

Implemented:
- Express application and local HTTP server entry point.
- Explicit CORS allow-list from `FRONTEND_ORIGIN`.
- JSON request parsing with a 1 MB body limit.
- `GET /api/v1/health` liveness endpoint.
- `GET /api/v1/health/ready` readiness endpoint backed by a real PostgreSQL `SELECT 1`.
- PostgreSQL connection pool with verified TLS by default and bounded pool configuration.
- TypeScript build and type-check scripts.
- Shared API contract package at `packages/contracts`.

Not implemented yet:
- Authentication/session issuance and authorization middleware in Express.
- Domain REST endpoints for users, commodities, markets, price observations, listings and orders.
- Versioned database migrations and backend integration tests.

The existing Next.js application still contains Better Auth, Server Actions and direct Drizzle database access. These are intentionally retained during the transition and must be migrated feature by feature. Do not treat the Express foundation as a completed production API.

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

For PostgreSQL and application setup, follow [Local Development](../docs/local-development.md).

1. Copy `.env.example` to `.env`.
2. Set `DATABASE_URL` to the PostgreSQL instance you intend to use.
3. Set `DATABASE_SSL=disable` only for local PostgreSQL.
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

- `DATABASE_URL`: Neon **pooled** connection string (hostname includes `-pooler`) for runtime traffic.
- `DATABASE_URL_UNPOOLED`: Neon **direct** connection string (hostname does not contain `-pooler`), reserved for future schema migrations and operations requiring a stable PostgreSQL session.

Use the connection strings from Neon Console → Connect. Keep TLS verification enabled. Never put either URL in a `NEXT_PUBLIC_*` variable or commit credentials.

## Database safety

The local Docker Compose database is separate from Neon. Never point local setup scripts at shared Neon unless the operation has been reviewed and approved.

The frontend's Better Auth/Drizzle integration remains authoritative until a schema-preserving migration and backend authentication parity are implemented and verified. Do not run legacy schema bootstrap or demo seed scripts against a production/shared database.

## Vercel runtime

The existing Vercel project uses two Vercel Services configured in the repository-root `vercel.json`:

- `frontend`: `frontend/` (Next.js)
- `backend`: `backend/` (Express, `src/index.ts` exports the Express app)

The Vercel Express runtime invokes `src/index.ts` as a function. Local development continues to use `src/server.ts` and `pnpm dev:backend`; do not call `app.listen()` from the serverless entrypoint.

The Vercel project Root Directory must remain the repository root so it can read `vercel.json` and the root pnpm workspace. Node.js is pinned to 22.x. Configure `DATABASE_URL`, `DATABASE_SSL=verify-full`, `DATABASE_POOL_MAX=3`, `FRONTEND_ORIGIN`, and `BETTER_AUTH_SECRET` as server-side environment variables. Never expose them through `NEXT_PUBLIC_*`.

See [Vercel Hosting](../docs/vercel-hosting.md) and [Frontend–Backend Integration Guide](../docs/api-integration.md).
