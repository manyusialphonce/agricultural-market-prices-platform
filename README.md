# Agricultural Market Prices Platform

A Tanzania-focused agricultural market intelligence, farmer decision-support and produce marketplace platform.

## Repository architecture

- `frontend/`: Next.js web application.
- `backend/`: Node.js + Express REST API.
- `packages/contracts/`: shared API schemas and TypeScript contracts.
- `docs/`: architecture and integration documentation.

## Development

Requirements: Node.js LTS and pnpm 12.

Install dependencies from the repository root:

```bash
pnpm install
```

Run frontend:

```bash
pnpm dev:frontend
```

Run backend (after backend dependencies are installed):

```bash
pnpm dev:backend
```

The frontend currently contains legacy Next.js server-side functionality while the backend API foundation is being introduced. Feature migration is incremental; do not assume all business workflows have already moved to REST endpoints.

See:
- [Target architecture](docs/architecture/target-architecture.md)
- [Frontend–backend integration guide](docs/api-integration.md)
- [Backend status](backend/README.md)
