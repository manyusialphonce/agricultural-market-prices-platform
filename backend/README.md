# Backend API

This folder is reserved for the separately deployable Node.js + TypeScript REST API.

## Planned stack
- Node.js
- TypeScript
- Express
- PostgreSQL
- Drizzle ORM
- Zod for request validation
- OpenAPI for API documentation
- Vitest or Jest for automated tests

## Planned module boundaries
- `auth`: registration, login, sessions, password reset and role enforcement
- `users`: farmer, buyer, administrator and data-collector profiles
- `commodities`: commodity catalogue and units
- `markets`: regions, districts and market locations
- `market-prices`: observations, sources, submissions and verification
- `listings`: farmer produce listings and moderation
- `purchase-requests`: buyer requests and negotiation
- `orders`: order lifecycle and transaction-safe quantity updates
- `notifications`: in-app notifications
- `reports`: administrative and operational reporting

## Current status

The API has not yet been implemented. The existing application still contains Next.js Server Actions and direct Drizzle access. This README defines the intended boundary only; it does not represent a running backend.

See [Target Architecture](../docs/architecture/target-architecture.md) and [Frontend–Backend Integration Guide](../docs/api-integration.md).
