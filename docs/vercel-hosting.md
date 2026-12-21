# Vercel Hosting — Frontend and Backend

The frontend and Express API run as two Vercel Services inside the existing Vercel project. This keeps the original frontend hosting project and public domain, avoids an external Render service, and avoids requiring a second Vercel project.

## Routing

The root `vercel.json` declares two services:

- `frontend` → `frontend/` (Next.js)
- `backend` → `backend/` (Express, entrypoint `src/index.ts`)

The rewrite sends `/api/*` to the backend first and all remaining paths to the frontend. The existing frontend API client uses same-origin requests by default, so production requests stay on the existing Vercel domain. For local development, keep `NEXT_PUBLIC_API_BASE_URL=http://localhost:4000`.

## Vercel project settings

The existing project `agricultural-market-prices-platform` must use the repository root as its Root Directory so Vercel can read root `vercel.json` and discover both services. Keep the existing Git repository connection and existing production domain. Node.js runtime should be 22.x.

Do not create a second Vercel project for the backend. The Vercel Services configuration is the intended deployment topology.

## Environment variables

The existing project already has a Neon-provided `DATABASE_URL` environment variable. Verify it points to the intended `agri_market_prices` Neon database before relying on it. Keep it server-side.

Configure:

| Key | Value |
|---|---|
| `DATABASE_URL` | Neon pooled PostgreSQL connection string for `agri_market_prices` |
| `DATABASE_SSL` | `verify-full` |
| `DATABASE_POOL_MAX` | `3` initially to limit per-instance PostgreSQL connections |
| `FRONTEND_ORIGIN` | Existing production frontend origin; used by Express CORS |
| `NODE_ENV` | Vercel supplies production mode for production deployments |

Do not expose database credentials in `NEXT_PUBLIC_*` variables. The frontend API client uses same-origin `/api/v1/*` requests in production when `NEXT_PUBLIC_API_BASE_URL` is not set.

## Verify after deployment

1. Open the existing frontend production domain and check the homepage and existing auth routes.
2. Backend liveness: `https://YOUR-EXISTING-VERCEL-DOMAIN/api/v1/health` should return HTTP 200.
3. Backend readiness: `https://YOUR-EXISTING-VERCEL-DOMAIN/api/v1/health/ready` should return HTTP 200 with database connected.
4. Send a browser preflight request from the frontend origin and confirm CORS permits that exact origin.
5. Inspect Vercel function logs for database connection errors. Never paste connection strings into logs or issue reports.

## Important scope boundary

Vercel hosting and database connectivity do not mean that all marketplace or agricultural-price domain APIs exist. At this stage, the Express backend exposes health/readiness only; existing frontend Better Auth and Drizzle features remain authoritative until migrated and tested. No schema migration or seed script should be run against Neon until Phase 03 live schema reconciliation is complete.

## Local development

Local developers continue using Docker Compose PostgreSQL and the normal Node server:

```bash
docker compose up -d postgres
pnpm install
pnpm dev:backend
pnpm dev:frontend
```

Use the local environment settings in [Local Development](local-development.md). Local PostgreSQL remains independent from Neon.
