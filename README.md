# Agricultural Market Prices Platform

A Tanzania-focused agricultural market intelligence, farmer decision-support and produce marketplace platform.

## Repository architecture

- `frontend/`: Next.js web application.
- `backend/`: Node.js + Express REST API.
- `packages/contracts/`: shared API schemas and TypeScript contracts.
- `docs/`: architecture, integration and development documentation.

## Hosting and database

The Next.js frontend remains hosted on **Vercel**. The Express API is configured as a separate **Render** Web Service through the root `render.yaml` Blueprint. Both use the same Neon PostgreSQL database for live testing. Local development continues to use ordinary PostgreSQL through Docker Compose.

- [Backend hosting on Render](docs/backend-hosting-render.md)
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
- [Frontend–backend integration guide](docs/api-integration.md)
- [Backend status](backend/README.md)
