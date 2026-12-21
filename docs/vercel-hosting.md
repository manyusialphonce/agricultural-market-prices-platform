# Vercel Hosting — Frontend and Backend

The frontend and Express API are deployed as two separate Vercel projects from this monorepo. This avoids depending on an external Render service and lets each app keep its own runtime configuration.

## Frontend project

The existing Vercel project `agricultural-market-prices-platform` must use:

- Root Directory: `frontend`
- Framework Preset: Next.js
- Include files outside the Root Directory: enabled (the workspace lockfile and shared packages are at repository root)
- Node.js: 22.x

Keep its existing frontend domain and project identity. Do not create a replacement frontend project.

## Backend project

Create a second Vercel project named `agricultural-market-prices-api` linked to the same GitHub repository:

- Root Directory: `backend`
- Framework Preset: Express
- Include files outside the Root Directory: enabled
- Node.js: 22.x
- Install command: leave automatic detection enabled initially; the root pnpm workspace and lockfile must be used.
- Build command: `pnpm build`
- Output directory: leave automatic detection enabled.

The backend's `src/index.ts` exports the existing Express app for Vercel's Node.js Functions runtime. Local development still starts `src/server.ts`; do not call `listen()` from the serverless entrypoint.

## Backend environment

Set these values on the backend Vercel project for Production and Preview as appropriate:

| Key | Value |
|---|---|
| `DATABASE_URL` | Neon pooled PostgreSQL connection string for `agri_market_prices` |
| `DATABASE_SSL` | `verify-full` |
| `DATABASE_POOL_MAX` | `3` initially to limit per-instance PostgreSQL connections |
| `FRONTEND_ORIGIN` | Exact frontend Vercel origin, no trailing slash |
| `NODE_ENV` | `production` |

Database credentials must be server-side encrypted environment variables and must never use a `NEXT_PUBLIC_*` prefix.

## Frontend environment

On the existing frontend project, set:

| Key | Value |
|---|---|
| `DATABASE_URL` | Same Neon pooled connection string (Better Auth/Drizzle currently still run in the frontend) |
| `DATABASE_SSL` | `verify-full` |
| `NEXT_PUBLIC_API_BASE_URL` | Backend Vercel HTTPS deployment URL, without trailing slash |

The API base URL is public and may use `NEXT_PUBLIC_`; the database URL must not.

## Verify after deployment

1. Frontend: open its Vercel production domain and check the homepage and existing auth routes.
2. Backend liveness: `https://YOUR-API-DOMAIN/api/v1/health` should return HTTP 200.
3. Backend readiness: `https://YOUR-API-DOMAIN/api/v1/health/ready` should return HTTP 200 with database connected.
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
