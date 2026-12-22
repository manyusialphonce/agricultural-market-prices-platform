# Frontend–Backend Integration Guide

## Current status

The repository now has separate `frontend/` and `backend/` workspace packages. The frontend has a centralized API request helper at `frontend/lib/api-client.ts`. The Express backend currently exposes health endpoints only. Business features and authentication have **not** yet been migrated to the REST API.

## Local development

- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:4000`
- Liveness: `GET http://localhost:4000/api/v1/health`
- Readiness placeholder: `GET http://localhost:4000/api/v1/health/ready`

The readiness endpoint executes a real PostgreSQL `SELECT 1` and returns HTTP 503 if the backend cannot reach its configured database.

## Environment variables

### frontend/.env.local

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:4000
```

### backend/.env

```env
PORT=4000
NODE_ENV=development
FRONTEND_ORIGIN=http://localhost:3000
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE
```

Copy `frontend/.env.example` and `backend/.env.example` to the corresponding local environment files. Never commit populated secrets. Never expose database credentials or private keys through `NEXT_PUBLIC_*` variables.

## Request flow

```text
Browser
  -> Next.js frontend (localhost:3000)
  -> REST request /api/v1/* (localhost:4000)
  -> Express backend
  -> PostgreSQL (after backend database integration is completed)
```

In production, the root Vercel Services configuration routes `/api/auth/*` to the existing Next.js Better Auth handler, `/api/*` to the Express backend, and all other routes to the Next.js frontend. The backend must authenticate requests, validate input, authorize the user and resource, apply business rules, and access PostgreSQL. The frontend is responsible for presenting forms and API responses; it is not a security boundary.

## Using the frontend API client

Import `apiRequest` from `@/lib/api-client`:

```ts
type HealthResponse = {
  data: {
    service: string;
    status: "ok" | "ready";
    timestamp?: string;
  };
};

const health = await apiRequest<HealthResponse>("/health");
```

For a JSON mutation:

```ts
await apiRequest("/example-resource", {
  method: "POST",
  body: JSON.stringify({ value: "example" }),
});
```

These examples show the integration convention. Only the health route currently exists; `/example-resource` is not an implemented endpoint.

## Authentication and browser cookies

The current repository uses Better Auth with Next.js-specific integration. It must not be moved mechanically into Express. Before migration, design and test the session model end to end.

For cookie-based browser sessions:
- Use HttpOnly and Secure cookies in production.
- Set SameSite based on the actual deployment topology.
- Configure exact allowed CORS origins and credential handling.
- Add CSRF protection for state-changing cookie-authenticated requests.
- Test login, logout, expiry, password reset and session revocation.
- Enforce roles and resource ownership in backend middleware/services.

A same-site deployment (for example, frontend and API on controlled subdomains of one domain) is generally easier to secure than unrelated cross-site origins.

## Initial API backlog

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/commodities` | List active commodities |
| GET | `/api/v1/markets` | Search markets |
| GET | `/api/v1/market-prices` | Query approved price observations |
| GET | `/api/v1/market-prices/history` | Historical observations |
| POST | `/api/v1/market-prices` | Submit an observation |
| POST | `/api/v1/market-prices/:id/verify` | Verify or reject an observation |
| GET | `/api/v1/listings` | Browse marketplace listings |
| POST | `/api/v1/listings` | Create farmer listing |
| POST | `/api/v1/purchase-requests` | Submit buyer purchase request |

These are planned endpoints, not implemented routes. Define schemas, authorization rules, status codes and OpenAPI documentation before connecting each frontend feature.
