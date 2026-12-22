# Phase 04 — Vercel Hosting and Runtime Readiness

**Status:** Frontend preview verified; CI passed on the previous backend entrypoint revision; a more specific runtime cause has been identified and a compiled CommonJS entrypoint remediation committed. The new backend deployment and Neon readiness are still pending Vercel quota reset.  
**Branch:** `deploy/backend-vercel-serverless`  
**Pull request:** #14  
**Date:** 2026-12-21

## 1. Hosting topology

One Vercel project builds two services from this repository:

- `frontend/`: Next.js application.
- `backend/`: Express API.

Rewrites route `/api/auth/*` to Next.js Better Auth, remaining `/api/*` to Express, and all other paths to Next.js. Render was not adopted.

## 2. Runtime failure: evidence and root cause

The READY preview deployment `dpl_7phbPQZ5Q3vxmYaz15DEyaQrVmFe` returned HTTP 500 for both backend health endpoints. Runtime logs captured the actual startup error:

```text
/var/task/app.js:1
import cors from "cors";
SyntaxError: Cannot use import statement outside a module
Application exited with code 1.
```

This is a module-format mismatch: the backend service was being loaded as CommonJS while a dependent bundled `app.js` was emitted as ESM. It is not evidence of a Neon connection failure; the application did not start far enough to execute the health route.

## 3. Corrective change committed

The latest branch revision now:

- Keeps the backend package in CommonJS mode.
- Compiles TypeScript with the CommonJS TypeScript compiler configuration.
- Sets the Vercel backend service build command to `pnpm build`.
- Points the Vercel backend entrypoint to the compiled `dist/index.js`, rather than the raw TypeScript `src/index.ts`.
- Retains `src/server.ts` for local development.

This makes the emitted JavaScript module format consistent with the runtime that loads it. This correction is technically aligned with Vercel's documented CommonJS/default-app export conventions, but must still pass a new deployed runtime test before it is considered verified.

## 4. CI evidence

GitHub Actions run [50867572252](https://github.com/manyusialphonce/agricultural-market-prices-platform/actions/runs/50867572252) passed for commit `fbbea56351e9bc0ae8f5a567cd9d3d43bc15039c`. All job steps passed, including dependency installation, backend typecheck/build, production TLS guard, backend health/CORS smoke test, and frontend production build.

That CI run predates the latest Vercel compiled-entrypoint configuration commit. A fresh CI run is required for the current PR head.

## 5. Vercel quota block

A new deployment request was rejected with:

```text
Resource is limited — try again in 24 hours
more than 100 (api-deployments-free-per-day)
```

Vercel's deployment API returned HTTP 402 and `retryAfter=86400`. Repeated deployment attempts are not useful until the quota window resets. The current READY preview is from an earlier commit and does not contain the compiled-entrypoint remediation.

## 6. Frontend, auth, and database

- Frontend preview returned HTTP 200.
- Better Auth session endpoint returned HTTP 200.
- Express liveness/readiness endpoints returned HTTP 500 on the older preview due to module loading failure.
- Neon readiness and database connectivity are therefore **not verified**.
- No Neon schema migration, seed, or user-data modification was performed.

## 7. Remaining acceptance gates

After the deployment quota resets:

1. Deploy the latest PR head.
2. Confirm backend `/api/v1/health` returns HTTP 200.
3. Confirm backend `/api/v1/health/ready` returns HTTP 200 with PostgreSQL connected.
4. Confirm Better Auth and frontend routes still return expected responses.
5. Run and pass CI on the exact current PR head.
6. Run the approved read-only Neon schema inspection.
7. Merge and promote only after all relevant gates pass.

The Express API currently provides health/readiness routes only. Backend authentication/session parity and the marketplace domain endpoints are not yet implemented. The frontend/backend language alignment with the original JavaScript specification is also a separate outstanding task; the repository currently uses TypeScript/TSX.
