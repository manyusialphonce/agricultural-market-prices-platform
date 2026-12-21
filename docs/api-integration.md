# Frontend–Backend Integration Guide

This guide describes how the Next.js frontend will communicate with the Node.js REST API after the separation is implemented.

## 1. Local development

Run the applications independently:

- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:4000`
- API health endpoint: `http://localhost:4000/api/v1/health`

The ports are proposed defaults and may be changed through environment configuration.

## 2. Environment variables

### frontend/.env.local

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:4000
```

Only the public API origin belongs in a `NEXT_PUBLIC_*` variable. Never place database credentials, private API keys or authentication signing secrets in the frontend environment.

### backend/.env

```env
PORT=4000
NODE_ENV=development
FRONTEND_ORIGIN=http://localhost:3000
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE
```

Use real local credentials in an ignored environment file. Commit only a sanitized `.env.example`; never commit populated secrets.

## 3. Request flow

```text
User's browser
    |
    v
Next.js frontend (localhost:3000)
    |
    | HTTPS/JSON request to /api/v1/...
    v
Node.js Express API (localhost:4000)
    |
    | Drizzle ORM
    v
PostgreSQL
```

The frontend sends requests and renders responses. The backend authenticates the request, validates input, checks permissions, applies business rules and reads/writes PostgreSQL.

## 4. Centralized frontend API client

Create one API client (for example, `frontend/src/lib/api-client.ts`) rather than scattering raw fetch calls throughout pages.

Illustrative browser-side example:

```ts
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  if (!API_BASE_URL) {
    throw new Error("NEXT_PUBLIC_API_BASE_URL is not configured");
  }

  const response = await fetch(
    `${API_BASE_URL}/api/v1${path}`,
    {
      ...init,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...init.headers,
      },
    },
  );

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error?.message ?? `API request failed: ${response.status}`);
  }

  return response.json() as Promise<T>;
}
```

This is an integration pattern, not a claim that the API client or backend endpoint has already been implemented. Add typed response schemas from `packages/contracts` when that package is established.

## 5. Example feature request

After the backend endpoint is implemented, the frontend can request market prices:

```ts
const prices = await apiRequest<MarketPrice[]>("/market-prices?commodityId=maize");
```

The backend endpoint is responsible for:
1. Validating query parameters.
2. Applying region, market, commodity, date and price-type filters.
3. Reading approved observations from PostgreSQL.
4. Returning provenance and verification metadata.
5. Returning a documented JSON response.

Do not recreate market-price business logic in the frontend.

## 6. Authentication and cookies

The current repository uses Better Auth with Next.js-specific integration. It must not be moved mechanically into Express.

Before migration, choose and test the backend session integration. For browser sessions:
- Set session cookies as HttpOnly and Secure in production.
- Configure SameSite based on whether frontend and API are same-site or cross-site.
- Set exact allowed CORS origins and `credentials: true` when cookie credentials are used.
- Add CSRF protection for state-changing cookie-authenticated requests.
- Verify login, logout, refresh/session expiry and password reset across both applications.
- Enforce roles and resource ownership in backend middleware/services, not only in Next.js layouts.

If frontend and API are deployed on different sites, cookie policy and browser third-party-cookie restrictions must be evaluated before choosing this approach. A same-site deployment such as separate subdomains is generally easier to operate.

## 7. First API endpoints to implement

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/health` | Service health |
| GET | `/api/v1/commodities` | List active commodities |
| GET | `/api/v1/markets` | Search markets |
| GET | `/api/v1/market-prices` | Query approved price observations |
| GET | `/api/v1/market-prices/history` | Historical observations |
| POST | `/api/v1/market-prices` | Submit an observation (authorized collector/admin) |
| POST | `/api/v1/market-prices/:id/verify` | Verify/reject observation (authorized reviewer) |
| GET | `/api/v1/listings` | Browse marketplace listings |
| POST | `/api/v1/listings` | Create farmer listing |
| POST | `/api/v1/purchase-requests` | Buyer purchase request |

These are proposed contracts; endpoint behavior and schemas must be specified and tested before frontend integration.
