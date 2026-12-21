# Phase 04 — Vercel Hosting and Runtime Readiness

**Status:** Frontend preview verified; backend runtime remediation prepared; final backend and Neon readiness verification blocked by Vercel deployment rate limit.  
**Branch:** `deploy/backend-vercel-serverless`  
**Pull request:** #14  
**Date:** 2026-12-21

## 1. Hosting topology

The existing Vercel project is configured to build two Vercel Services from the repository root:

- `frontend/`: Next.js application.
- `backend/`: Express API.

The root `vercel.json` routes:

1. `/api/auth/*` to the existing Next.js Better Auth route.
2. Remaining `/api/*` requests to the Express service.
3. All other requests to the Next.js frontend.

The Render deployment proposal was closed. No separate backend Vercel project was created.

## 2. Vercel project configuration

The existing Vercel project was updated to:

- Repository root as the project root (required to read root `vercel.json`).
- Node.js runtime 22.x.
- Framework auto-detection at the individual service level.
- Existing Git repository connection and project domain retained.

Encrypted project environment variables added:

- `DATABASE_SSL=verify-full`
- `DATABASE_POOL_MAX=3`
- `FRONTEND_ORIGIN` set to the existing Vercel frontend origin.
- `BETTER_AUTH_SECRET` generated for Better Auth and stored as an encrypted Vercel variable.

The existing Neon integration-provided `DATABASE_URL` was retained. Its value was not decrypted or copied into source code.

## 3. Verification evidence

### Verified

- Existing frontend production domain returned HTTP 200 during this audit.
- Vercel preview frontend returned HTTP 200.
- Better Auth session endpoint `/api/auth/get-session` returned HTTP 200 with an empty session response.
- Vercel Services build recognized two services and successfully built the Next.js frontend and Express service entrypoint.
- The Express TypeScript entrypoint passed Vercel's typecheck/build step.

### Not yet verified

- Express runtime health endpoint `/api/v1/health`.
- PostgreSQL readiness endpoint `/api/v1/health/ready`.
- Neon connectivity and schema inventory.
- Production deployment of the two-service configuration.

The tested backend preview returned a runtime error because the generated Vercel function could not resolve the `cors` package. The latest repository change declares the backend runtime dependencies at the workspace root as well as in the backend package so Vercel's root-level function dependency tracer can package them. That latest change has not yet received a new Vercel deployment.

## 4. Deployment rate limit

After repeated preview builds while diagnosing the serverless runtime, Vercel rejected the latest commit with:

```text
Deployment rate limited — retry in 24 hours.
```

This is a Vercel account/project deployment quota, not a source-code build error. No new Vercel deployment can currently be used to verify the latest root dependency adjustment. Do not repeatedly trigger builds before the rate-limit window resets.

## 5. Database and data safety

- No Neon schema migration was executed.
- No database seed was executed.
- No user records or marketplace data were modified.
- The readiness endpoint could not verify Neon because the Express function failed before request handling.
- Phase 03 read-only Neon schema inspection remains the required next database step before baseline or domain migrations.

## 6. Next verification gate

After the Vercel rate-limit window resets:

1. Deploy the latest PR head.
2. Verify frontend home and Better Auth routes.
3. Verify `/api/v1/health` returns HTTP 200.
4. Verify `/api/v1/health/ready` returns HTTP 200 and reports PostgreSQL connected.
5. If database readiness succeeds, perform the approved read-only Neon schema inspection.
6. Only then consider merging the hosting configuration to `main` and promoting the production deployment.

Do not claim the backend or Neon is live until steps 3 and 4 have passed.
