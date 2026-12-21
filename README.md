# Agricultural Market Prices Platform

A Tanzania-focused agricultural market intelligence, farmer decision-support and produce marketplace platform.

## Repository architecture

- `frontend/`: Next.js web application.
- `backend/`: Node.js + Express REST API.
- `packages/contracts/`: shared API schemas and TypeScript contracts.
- `docs/`: architecture, integration and development documentation.

## Development environments

The project supports both shared **Neon PostgreSQL for live testing** and **ordinary local PostgreSQL** for developers who clone the repository. Neon is not required to run the project on a local PC.

See the [Local Development Guide](docs/local-development.md) for Docker Compose PostgreSQL setup and local commands. For shared live testing, follow the [Neon Live Connection Runbook](docs/neon-live-connection.md).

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
- [Local development](docs/local-development.md)
- [Target architecture](docs/architecture/target-architecture.md)
- [Frontend–backend integration guide](docs/api-integration.md)
- [Backend status](backend/README.md)
