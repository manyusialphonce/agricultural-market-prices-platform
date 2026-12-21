# Local Development Guide

This repository supports two PostgreSQL environments without changing application code:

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

Copy the backend environment template:

**Windows PowerShell**
```powershell
Copy-Item backend/.env.example backend/.env
```

**macOS / Linux**
```bash
cp backend/.env.example backend/.env
```

Set these values in `backend/.env`:

```dotenv
NODE_ENV=development
PORT=4000
FRONTEND_ORIGIN=http://localhost:3000
DATABASE_URL=postgresql://agri_dev:agri_dev_local_only@localhost:5432/agri_market_prices
DATABASE_SSL=disable
DATABASE_POOL_MAX=10
```

Remove or leave unused the Neon `DATABASE_URL_UNPOOLED` entry from the template. Do not copy Neon credentials into this local configuration.

## Option B — Existing local PostgreSQL installation

Create a local database and user in your PostgreSQL installation, then configure `backend/.env` with that local connection string. For a local non-TLS connection use `DATABASE_SSL=disable`. If your local PostgreSQL instance is configured with TLS, use `DATABASE_SSL=verify-full` and configure its trusted CA as needed.

## Install and run the application

From the repository root:

```bash
pnpm install
pnpm dev:backend
```

In a second terminal, copy `frontend/.env.example` to `frontend/.env.local` if needed and ensure it contains:

```dotenv
NEXT_PUBLIC_API_BASE_URL=http://localhost:4000
```

Then run:

```bash
pnpm dev:frontend
```

- Frontend: http://localhost:3000
- Backend liveness: http://localhost:4000/api/v1/health
- Backend readiness (checks PostgreSQL): http://localhost:4000/api/v1/health/ready

A successful readiness response confirms that the backend can execute a database query. It does **not** mean the marketplace schema has been migrated or that all business APIs are implemented.

## Stop local PostgreSQL

```bash
docker compose down
```

To permanently delete the local database volume and all data stored in it:

```bash
docker compose down -v
```

The `-v` command is destructive and affects only the local Compose volume. Do not run it if you need the local data.

## Switching between Neon and local PostgreSQL

Only the backend environment configuration changes:

| Setting | Neon live testing | Local PostgreSQL |
|---|---|---|
| `DATABASE_URL` | Neon pooled URL | Local database URL |
| `DATABASE_SSL` | `verify-full` | `disable` for local non-TLS |
| `DATABASE_URL_UNPOOLED` | Neon direct URL for future migrations | Not required |
| `FRONTEND_ORIGIN` | Deployed frontend origin | `http://localhost:3000` |

Keep environment files out of Git. Never commit credentials or use `NEXT_PUBLIC_*` for database connection strings.

## Current implementation boundary

The backend currently has PostgreSQL connectivity and database-backed readiness checks. Authentication/session integration, versioned schema migrations, and marketplace domain endpoints are still pending. The existing Next.js Better Auth/Drizzle implementation remains in place during the incremental migration.

Do not run `frontend/scripts/apply-schema.mjs` or `frontend/scripts/seed-demo.mjs` against Neon/shared testing or production databases. Schema reconciliation and a safe migration baseline must be completed first.
