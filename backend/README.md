# Backend API

The backend is a separately deployable Node.js + TypeScript REST API built with Express.

## Current foundation

Implemented:
- Express application and HTTP server entry point.
- Environment loading with dotenv.
- Explicit CORS allow-list from `FRONTEND_ORIGIN`.
- JSON request parsing with a 1 MB body limit.
- `GET /api/v1/health` liveness endpoint.
- `GET /api/v1/health/ready` readiness placeholder.
- TypeScript build and type-check scripts.
- Shared API contract package at `packages/contracts`.

Not implemented yet:
- PostgreSQL connection owned by this API.
- Authentication/session issuance and authorization middleware.
- Domain REST endpoints for users, commodities, markets, price observations, listings and orders.
- Database migrations and backend integration tests.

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

1. Copy `.env.example` to `.env`.
2. Set `PORT`, `FRONTEND_ORIGIN` and a valid `DATABASE_URL` (database integration is not wired yet).
3. Install workspace dependencies from the repository root.
4. Run `pnpm dev:backend`.

See [Target Architecture](../docs/architecture/target-architecture.md) and [Frontend–Backend Integration Guide](../docs/api-integration.md).


## PostgreSQL readiness

The API reads its server-only `DATABASE_URL` and defaults to verified TLS. Set
`DATABASE_SSL=disable` only for local development or isolated CI; the backend
rejects that setting when `NODE_ENV=production`.

- `GET /api/v1/health` reports process liveness.
- `GET /api/v1/health/ready` performs a real PostgreSQL `SELECT 1` check and
  returns HTTP 503 if the database is not configured or unavailable.

The frontend's legacy Better Auth/Drizzle integration remains authoritative
until a schema-preserving migration and backend authentication parity are
implemented and verified. Do not run the legacy schema bootstrap or demo seed
against a production database.
