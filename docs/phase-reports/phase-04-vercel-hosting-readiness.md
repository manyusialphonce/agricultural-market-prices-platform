# Phase 04 — Vercel Hosting and Runtime Readiness

**Status:** Frontend preview verified; Express runtime remediation committed; backend and Neon readiness remain unverified because Vercel deployment quota is exhausted.  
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

The existing Vercel project uses the repository root, Node.js 22.x, the existing Git connection and project domain. Encrypted server-side variables include `DATABASE_SSL=verify-full`, `DATABASE_POOL_MAX=3`, `FRONTEND_ORIGIN`, and `BETTER_AUTH_SECRET`. The existing Neon integration-provided `DATABASE_URL` was retained; its value was not decrypted or copied into source code.

## 3. Verification evidence

### Verified

- Existing frontend production domain returned HTTP 200 during this audit.
- Preview deployment `dpl_2VhCxRsa9EKyJhSrgMqNLPzx4YZw` reached Vercel state `READY`.
- Preview homepage returned HTTP 200 and rendered the ShambaPulse Next.js application.
- Vercel recognized both services and completed the Next.js production build and Express TypeScript entrypoint build/typecheck.
- Earlier inspection of the existing preview confirmed Better Auth's session endpoint returned HTTP 200 with an empty session response.

### Failed / not verified

- Preview `GET /api/v1/health` returned HTTP 500 `FUNCTION_INVOCATION_FAILED`.
- Preview `GET /api/v1/health/ready` returned HTTP 500 `FUNCTION_INVOCATION_FAILED`; Neon connectivity is therefore not verified.
- Vercel runtime logs for the backend show `Application exited with code 1`; the platform did not expose a more specific stack trace in the retrieved runtime log.
- The CI runs triggered during rapid sequential commits were cancelled by workflow concurrency; no successful CI result exists for the latest PR head.
- No production deployment of the two-service configuration has been verified.

## 4. Runtime remediation committed

The backend entrypoint was aligned with Vercel's documented Express module conventions:

- `backend/package.json` uses `"type": "module"`.
- `backend/src/index.ts` exports the Express app as `export default app`.
- `backend/tsconfig.json` uses `NodeNext` module and module resolution settings to match the existing ESM-style `.js` import specifiers.

These changes are committed on the PR branch. They have **not** been runtime-verified because a new Vercel deployment is currently blocked by the account/project deployment limit. The previously observed runtime exit is not represented as fixed.

## 5. Deployment rate limit

Vercel rejected subsequent preview deployments with:

```text
Resource is limited — try again in 24 hours
(more than 100, code: "api-deployments-free-per-day")
```

This is an account/project deployment quota. Do not repeatedly trigger builds before the quota window resets. The existing READY preview is from an earlier commit and does not include the latest ESM entrypoint remediation.

## 6. Database and data safety

- No Neon schema migration was executed.
- No seed operation was executed.
- No user records or marketplace data were modified.
- Neon readiness remains unverified because the Express function failed before the health/readiness handlers could respond.
- Phase 03 read-only Neon schema inspection remains the required next database step after backend readiness passes.

## 7. Next verification gate

After Vercel permits a new deployment:

1. Deploy the latest PR head.
2. Verify the frontend home and Better Auth routes.
3. Verify `/api/v1/health` returns HTTP 200.
4. Verify `/api/v1/health/ready` returns HTTP 200 and reports PostgreSQL connected.
5. Run CI against the exact latest PR head and confirm all jobs pass.
6. If database readiness succeeds, perform the approved read-only Neon schema inspection.
7. Only then consider merging the hosting configuration to `main` and promoting production.

Do not claim the backend, Neon connection, or complete marketplace API is live until the relevant checks have passed. The Express API currently contains health/readiness routes only; domain API and backend authentication parity remain future implementation work.
