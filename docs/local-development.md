# Local Development Guide

This repository supports two PostgreSQL environments:

- **Shared live testing:** Neon PostgreSQL.
- **Local development:** a developer's own PostgreSQL server, including the provided Docker Compose service.

Neon is not a runtime requirement. Anyone who clones the repository can run the project locally with PostgreSQL installed on their PC.

## Requirements

- Node.js LTS
- pnpm 12 (the repository pins pnpm 12.3.4)
- Docker Desktop with Docker Compose, **or** PostgreSQL 16+ installed locally

## Option A — Local PostgreSQL with Docker (recommended)

From the repository root:

```bash
docker compose up -d postgres
```

This starts PostgreSQL on `localhost:5432` with a persistent Docker volume named `agri_postgres_data`. The local development credentials and database name are declared in `docker-compose.yml`; they are for local development only and must never be reused in production.

Copy both environment templates:

**Windows PowerShell**
```powershell
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env.local
```

**macOS / Linux**
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

Set the following values in **both** `backend/.env` and `frontend/.env.local`:

```dotenv
DATABASE_URL=postgresql://agri_dev:agri_dev_local_only@localhost:5432/agri_market_prices
DATABASE_SSL=disable
```

The frontend still uses the legacy Better Auth/Drizzle database integration, so it also needs the database URL. The backend and frontend should point to the same local database during development. Keep the frontend API URL in `frontend/.env.local`:

```dotenv
NEXT_PUBLIC_API_BASE_URL=http://localhost:4000
```

In `backend/.env`, retain the local values:

```dotenv
NODE_ENV=development
PORT=4000
FRONTEND_ORIGIN=http://localhost:3000
DATABASE_POOL_MAX=10
```

Remove or leave unused the Neon `DATABASE_URL_UNPOOLED` entry from the backend template. Do not copy Neon credentials into local environment files.

## Option B — Existing local PostgreSQL installation

Create a local database and user in your PostgreSQL installation, then set the same local `DATABASE_URL` in both environment files. For local PostgreSQL without TLS use `DATABASE_SSL=disable`. If your local PostgreSQL instance uses TLS, set `DATABASE_SSL=verify-full` and configure its trusted CA as needed.

## Install and run the application

From the repository root:

```bash
pnpm install
```

In one terminal:

```bash
pnpm dev:backend
```

In a second terminal:

```bash
pnpm dev:frontend
```

- Frontend: http://localhost:3000
- Backend liveness: http://localhost:4000/api/v1/health
- Backend readiness (checks PostgreSQL): http://localhost:4000/api/v1/health/ready

A successful readiness response confirms that the backend can execute a database query. It does **not** mean the marketplace schema has been migrated or that all business APIs are implemented.

## Option C — Neon shared live testing

Configure the Neon pooled connection string as `DATABASE_URL` in the backend deployment environment and in the frontend deployment environment (the frontend still owns legacy Better Auth/Drizzle access). Set `DATABASE_SSL=verify-full` in both environments. Keep `DATABASE_URL_UNPOOLED` as a backend server-only variable for future migration tooling; it is not used by the current runtime.

Never expose database URLs through `NEXT_PUBLIC_*`, commit them, or paste credentials into issues/PRs.

## Switching between Neon and local PostgreSQL

Change only server-side environment variables:

| Setting | Neon live testing | Local PostgreSQL |
|---|---|---|
| `DATABASE_URL` | Neon pooled URL | Local database URL |
| `DATABASE_SSL` | `verify-full` | `disable` for local non-TLS |
| `DATABASE_URL_UNPOOLED` | Neon direct URL for future migrations | Not required |
| `FRONTEND_ORIGIN` | Deployed frontend origin | `http://localhost:3000` |

The frontend and backend must use the same intended database for the current legacy architecture. Local environment files must stay out of Git.

## Stop local PostgreSQL

```bash
docker compose down
```

To permanently delete the local database volume and all data stored in it:

```bash
docker compose down -v
```

The `-v` command is destructive and affects only the local Compose volume. Do not run it if you need the local data.

## Current implementation boundary

Both frontend and backend can connect to PostgreSQL, and backend readiness checks execute a real database query. Authentication/session integration in Express, versioned schema migrations, and marketplace domain endpoints are still pending. The existing Next.js Better Auth/Drizzle implementation remains in place during the incremental migration.

The frontend database connection now verifies TLS certificates by default. `DATABASE_SSL=disable` is accepted only outside production and is intended for local non-TLS PostgreSQL.

Do not run `frontend/scripts/apply-schema.mjs` or `frontend/scripts/seed-demo.mjs` against Neon/shared testing or production databases. Schema reconciliation and a safe migration baseline must be completed first.
