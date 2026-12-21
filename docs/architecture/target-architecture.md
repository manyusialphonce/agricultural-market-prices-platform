# Target Architecture

## Decision

The platform will evolve into a single-repository monorepo with separately deployable frontend and backend applications.

- **Frontend:** Next.js 16, React 19, TypeScript, Tailwind CSS.
- **Backend:** Node.js, TypeScript, Express REST API.
- **Database:** PostgreSQL, accessed only by the backend.
- **ORM and migrations:** Drizzle ORM, owned and executed by the backend.
- **Shared contracts:** TypeScript/Zod API schemas and DTOs in `packages/contracts`.
- **Repository strategy:** one Git repository; independent application folders and deployment configurations.

Express is selected as the initial backend HTTP framework because it is a conventional Node.js REST API framework and keeps the API boundary explicit. This decision can be revisited before backend implementation if project constraints require it.

## Target repository layout

```text
agricultural-market-prices-platform/
├── frontend/
│   ├── app/                    # Next.js routes and layouts
│   ├── components/             # UI components
│   ├── public/                 # Static assets
│   ├── src/                    # Frontend-only helpers and API client (if adopted)
│   ├── package.json
│   └── next.config.mjs
├── backend/
│   ├── src/
│   │   ├── app.ts              # Express application composition
│   │   ├── server.ts           # HTTP server entry point
│   │   ├── config/             # Environment and runtime configuration
│   │   ├── middleware/         # Authentication, authorization, errors
│   │   ├── modules/            # Feature modules (auth, users, markets, prices...)
│   │   ├── database/           # Drizzle schema, migrations and connection
│   │   └── common/             # Shared backend-only utilities
│   ├── tests/
│   └── package.json
├── packages/
│   └── contracts/              # Shared request/response schemas and DTOs
├── docs/
│   ├── architecture/
│   └── api-integration.md
├── pnpm-workspace.yaml
├── package.json                # Workspace scripts only
└── README.md
```

## Ownership boundaries

### Frontend owns
- Pages, layouts, components, responsive behavior and accessibility.
- Form state and client-side validation for user experience.
- Calling backend API endpoints through one typed API client.
- Rendering API responses, loading states and errors.

The frontend must not connect directly to PostgreSQL, contain database credentials, or enforce authorization as its only security control.

### Backend owns
- Authentication/session issuance and verification.
- Server-side role and resource authorization.
- Business rules and validation.
- REST API endpoints and response contracts.
- Database queries, transactions, migrations and persistence.
- Price observation provenance, moderation and verification.
- Marketplace listings, purchase requests, negotiations and order lifecycle.

### Database owns
- Durable relational records and constraints.
- Foreign keys, unique constraints, indexes and transaction integrity.
- Historical market-price observations (append-only business history where appropriate).

## API versioning and response conventions

- Prefix endpoints with `/api/v1`.
- Use JSON request and response bodies.
- Use appropriate HTTP status codes.
- Return a consistent error envelope, for example:
  `{ "error": { "code": "VALIDATION_ERROR", "message": "Check the submitted fields", "fields": {} } }`.
- Never expose database internals, secrets, password hashes or stack traces.
- Document endpoints with OpenAPI before broad frontend integration.

## Security boundary

- Browser requests must reach the backend API over HTTPS in production.
- Prefer HttpOnly, Secure cookies for browser sessions; define exact SameSite, CORS and CSRF settings for the deployment topology.
- Allow only explicitly configured frontend origins. Do not use wildcard CORS with credentials.
- Validate all input on the backend, even if the frontend validates it too.
- Authorize every protected operation on the backend, including object ownership.
- Keep secrets in backend environment variables or the hosting provider's secret manager.
- Never put `DATABASE_URL`, private API keys or signing secrets in `NEXT_PUBLIC_*` variables.

## Important migration constraint

The current codebase is a Next.js full-stack application: it contains Next.js Server Actions, Next-specific Better Auth integration, direct Drizzle database access and server-side session helpers. Moving files into a folder named `frontend` does **not** separate the backend.

The migration must therefore be incremental:
1. Preserve the existing `main` branch and working application.
2. Establish the monorepo workspace and move the Next.js application as a coherent unit.
3. Create the Express backend application and health endpoint.
4. Define shared API contracts.
5. Migrate one vertical feature at a time from Server Actions/direct DB access to backend REST endpoints.
6. Move authentication and authorization only after cookie/session, CORS, CSRF and role enforcement are designed and tested.
7. Remove legacy Next.js database access only after all consumers have migrated.

Do not delete or disable existing functionality during the transition. Do not deploy the split architecture until build, tests and end-to-end checks pass.
