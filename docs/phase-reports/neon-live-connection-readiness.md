# Neon Live Connection Setup — Operational Readiness

**Status:** deployment runbook prepared; live credential configuration and connectivity verification pending  
**Branch:** `docs/neon-live-connection-runbook`

## Completed in this change

- Documented how to select the Neon pooled runtime connection for the intended `agri_market_prices` database.
- Documented the required frontend and backend server-side environment variables.
- Documented redeployment requirements and the backend readiness URL.
- Clarified that both frontend and backend currently use the same database independently; the frontend Better Auth/Drizzle layer remains authoritative for existing authentication.
- Preserved local PostgreSQL support.
- Explicitly prohibited committing secrets and running legacy schema/seed scripts or unreviewed migrations against shared Neon.

## Not performed / not verified

- No database credential was committed or stored in GitHub.
- No Vercel or backend-host environment variables were changed; hosting-account access is not available through this repository workflow.
- No connection to Neon was attempted.
- No schema, migration, seed, or data writes were performed.
- No live frontend authentication or backend readiness test has passed yet.

## Required deployment verification

1. Add the Neon pooled `DATABASE_URL` and `DATABASE_SSL=verify-full` to the frontend hosting environment.
2. Add the same `DATABASE_URL`, `DATABASE_SSL=verify-full`, `NODE_ENV=production`, and exact `FRONTEND_ORIGIN` to backend hosting.
3. Set `NEXT_PUBLIC_API_BASE_URL` on the frontend to the deployed backend HTTPS URL.
4. Redeploy both services.
5. Verify `/api/v1/health/ready` reports database connected.
6. Test the existing frontend sign-in/session flow.
7. Complete the read-only Neon schema inspection before any schema migration.

## Security note

A database password was pasted into the conversation. Treat that credential as exposed and rotate it in Neon before using it for a live deployment. This change deliberately does not copy that password into repository files or deployment configuration.
