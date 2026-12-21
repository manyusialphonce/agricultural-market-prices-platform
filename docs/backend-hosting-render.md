# Backend Hosting — Render

This repository keeps the Next.js frontend on Vercel and deploys the Express API as a separate Render Web Service. Both services use the same Neon PostgreSQL database during live testing.

## Deployment definition

The root `render.yaml` is a Render Blueprint for the API. It deliberately keeps the repository root as the service root because the API uses the root pnpm workspace, lockfile, and shared packages. It builds only `@agri/backend`.

The Blueprint uses Render's Free instance plan for initial testing. Free instances can spin down after inactivity and have cold starts; use an always-on paid instance before relying on the API for production traffic.

## Create the backend service

1. Connect the Render account to GitHub if it is not already connected.
2. In Render, choose **New → Blueprint** and select this repository.
3. Select branch `main` and the root `render.yaml`.
4. Review the service `agricultural-market-prices-api` and deploy the Blueprint.
5. When prompted for the two unsynced variables, enter:
   - `DATABASE_URL`: the Neon pooled connection string for database `agri_market_prices`; copy it directly from Neon Console. Never put it in Git.
   - `FRONTEND_ORIGIN`: the exact Vercel frontend origin, for example `https://agricultural-market-prices-platform.vercel.app` (no trailing slash).
6. Wait for the Render service to finish deploying and copy its public HTTPS URL.

The health check intentionally uses `/api/v1/health` (liveness), not the database readiness endpoint. This allows the service to start before its database secret is entered or corrected. Verify database connectivity separately at:

```text
https://YOUR-RENDER-SERVICE.onrender.com/api/v1/health/ready
```

A successful response must report `status: ready` and `dependencies.database: connected`. A 503 response means the service is running but cannot connect to Neon; check the Render environment variables and logs without exposing the connection string.

## Keep the frontend on Vercel

The existing Vercel project remains the frontend deployment. Because the Next.js app now lives under `frontend/`, its Vercel **Root Directory** must be `frontend`. Keep **Include files outside the Root Directory in the Build Step** enabled so Vercel can access the root pnpm workspace manifest and lockfile.

In Vercel Project → Settings → Environment Variables, set:

| Variable | Value |
|---|---|
| `DATABASE_URL` | Same Neon pooled connection string used by Render (server-side only) |
| `DATABASE_SSL` | `verify-full` |
| `NEXT_PUBLIC_API_BASE_URL` | Render API public HTTPS URL, without a trailing slash |

Apply the variables to the intended Preview and/or Production environments, then redeploy the frontend. The public API base URL is a build-time public setting; do not put database credentials in any `NEXT_PUBLIC_*` variable.

## Local development remains separate

Developers cloning the repository continue to use the root Docker Compose PostgreSQL service and local environment files as documented in [Local Development](local-development.md). Local `DATABASE_SSL=disable` is allowed only outside production. Do not copy hosted secrets into `.env.example` or commit local `.env` files.

## Current capability boundary

This deployment exposes the backend health and database-readiness foundation. It does not mean that all marketplace, price-observation, authentication, or farmer/buyer workflows have already migrated to the Express API. The frontend's existing Better Auth/Drizzle integration remains authoritative until each migration is implemented and tested. Do not run the legacy schema bootstrap or demo seed against Neon; follow the [Neon Live Connection Runbook](neon-live-connection.md) and Phase 03 migration safety requirements.
