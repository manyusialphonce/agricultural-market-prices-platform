# Agricultural Market Prices Platform

A Tanzania-focused agricultural market intelligence, farmer decision-support and produce marketplace platform.

## Repository architecture

- `frontend/`: Next.js web application.
- `backend/`: Node.js + Express REST API.
- `packages/contracts/`: shared API schemas and TypeScript contracts.
- `docs/`: architecture, integration and development documentation.

## Hosting and database

The existing Vercel project hosts both applications as separate Vercel Services from this monorepo: Next.js frontend under `frontend/` and Express API under `backend/`. Requests to `/api/*` are routed to the Express service; all other paths are routed to the frontend. Both use the same Neon PostgreSQL database for live testing. Local development continues to use ordinary PostgreSQL through Docker Compose.

- [Vercel hosting architecture](docs/vercel-hosting.md)
- [Phase 04 Vercel hosting readiness report](docs/phase-reports/phase-04-vercel-hosting-readiness.md)
- [Neon live connection runbook](docs/neon-live-connection.md)
- [Local development guide](docs/local-development.md)

## Basic commands

Install dependencies from the repository root:

```bash
pnpm install
```

Run frontend:

```bash
pnpm dev:frontend
```

Run backend:

```bash
pnpm dev:backend
```

The frontend currently contains legacy Next.js server-side functionality while the backend API foundation is being introduced. Feature migration is incremental; do not assume all business workflows have already moved to REST endpoints.

See:
- [Target architecture](docs/architecture/target-architecture.md)
- [Frontend–Backend Integration Guide](docs/api-integration.md)
- [Backend status](backend/README.md)
