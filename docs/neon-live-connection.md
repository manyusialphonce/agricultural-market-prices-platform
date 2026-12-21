# Neon Live Database Connection Runbook

**Purpose:** configure the existing frontend and backend to use the same Neon PostgreSQL database for live testing, without committing credentials or changing database schema.

## 1. Current architecture

The current application still uses the frontend's Better Auth/Drizzle integration for authentication and existing marketplace data. The Express backend has its own PostgreSQL pool and a readiness endpoint that executes `SELECT 1`.

Until authentication and data access have been migrated and tested, both applications must point to the same intended database:

- Frontend: `frontend/lib/db/index.ts`
- Backend: `backend/src/database.ts`

This configuration does not migrate tables, create missing tables, or prove that the live schema matches the repository.

## 2. Obtain the runtime connection string

In Neon Console:

1. Open the intended project and branch.
2. Open **Connect**.
3. Select database `agri_market_prices` and the intended role.
4. Enable **Connection pooling**; the hostname must contain `-pooler`.
5. Copy the pooled connection string directly from Neon.

Use the exact Neon-issued string as the secret value. Do not manually construct or edit the hostname. Keep the password out of source files, commits, screenshots, issues, pull requests, and chat.

Neon recommends pooled connections for application runtime traffic. Use a separate direct (non-pooled) connection for schema migrations and other operations that require a stable session. See [Neon connection pooling](https://neon.com/docs/connect/connection-pooling).

## 3. Configure the frontend deployment

In the frontend hosting provider's project settings, add these **server-side** environment variables for the live-testing environment:

| Variable | Value |
|---|---|
| `DATABASE_URL` | Neon pooled connection string copied from Neon Console |
| `DATABASE_SSL` | `verify-full` |
| `NEXT_PUBLIC_API_BASE_URL` | Public HTTPS URL of the deployed Express backend |

The frontend database URL must not use a `NEXT_PUBLIC_` prefix. Redeploy the frontend after changing environment variables.

For Vercel: **Project → Settings → Environment Variables**. Add the variables to the environment that will be deployed (Preview and/or Production as intended), then redeploy.

## 4. Configure the backend deployment

In the backend hosting provider's service settings, add:

| Variable | Value |
|---|---|
| `NODE_ENV` | `production` |
| `PORT` | Use the port assigned by the hosting provider; the application defaults to `4000` |
| `FRONTEND_ORIGIN` | Exact deployed frontend origin, including scheme; no trailing slash |
| `DATABASE_URL` | The same Neon pooled connection string used by the frontend |
| `DATABASE_SSL` | `verify-full` |
| `DATABASE_POOL_MAX` | `10` |

Keep `DATABASE_URL_UNPOOLED` unset until a migration workflow is implemented and reviewed. If it is later needed, obtain a separate direct connection string from Neon Console with connection pooling disabled; do not derive it by editing the pooled URL.

Redeploy/restart the backend after saving the variables.

## 5. Verify connectivity

After deployment, open:

`https://YOUR-BACKEND-HOST/api/v1/health/ready`

Expected successful response includes:

```json
{
  "data": {
    "service": "agricultural-market-prices-api",
    "status": "ready",
    "dependencies": {
      "database": "connected"
    }
  }
}
```

A `503 SERVICE_NOT_READY` response means the backend could not complete its database readiness query. Check the backend deployment logs and confirm the database URL, role/database selection, network access, and TLS settings. Never paste credentials into logs or support messages.

This endpoint proves that the backend can execute a simple query. It does not prove that frontend Better Auth works, that all application tables exist, or that the database schema is reconciled.

For frontend verification, test the existing sign-in/session flow in the deployed frontend and inspect server-side logs for database errors. Do not run demo seed scripts.

## 6. Local PostgreSQL remains supported

For a developer's own PC, use the instructions in [Local Development](local-development.md). Set the local PostgreSQL URL in both `backend/.env` and `frontend/.env.local`, with `DATABASE_SSL=disable` only for local non-TLS development.

Never copy the shared Neon URL into committed files or reuse the local Compose password in a hosted environment.

## 7. Database safety boundary

Do not run any of the following against the shared Neon database until the Phase 03 live schema inspection and migration plan have been reviewed:

- `frontend/scripts/apply-schema.mjs`
- `frontend/scripts/seed-demo.mjs`
- Unreviewed `drizzle-kit push`, schema push, or ad hoc DDL

The current frontend schema remains the application schema authority while Better Auth is still hosted in Next.js. First compare Neon catalog metadata against the repository schema, confirm backup/restore readiness, and design an additive, versioned migration plan. Never replay table-creation DDL as a baseline over an existing database.

## 8. What this repository change does not do

This runbook documents the exact deployment configuration. It does not insert credentials into GitHub, configure a hosting provider account, contact the Neon database, run migrations, or claim that a live connection has been established. Those actions require access to the relevant hosting/Neon account and must be verified independently.
