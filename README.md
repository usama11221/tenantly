<div align="center">

# Tenantly

**A production-style, multi-tenant AI SaaS starter: Angular 20 + NestJS 11.**
Every organization gets its own knowledge base and AI assistant, with strict data isolation and role-based access control.

[**Live demo**](https://usama11221.github.io/tenantly/) · [API docs (Swagger)](https://tenantly-api.onrender.com/api/swagger) · [How it works](#how-tenant-isolation-works)

![CI](https://github.com/usama11221/tenantly/actions/workflows/ci.yml/badge.svg)
![Angular](https://img.shields.io/badge/Angular-20-dd0031?logo=angular&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS-11-e0234e?logo=nestjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-2bb673)

<img src="docs/dashboard.png" alt="Tenantly dashboard" width="900">

</div>

## Try it in 10 seconds

Open the [live demo](https://usama11221.github.io/tenantly/) and click any demo account. All share the password `demo1234`.

| Account | Organization | Role | What to try |
|---|---|---|---|
| Ava | Acme Corp | owner | Everything, including the audit log |
| Adam | Acme Corp | admin | Invite people, change roles |
| Mia | Acme Corp | member | Write docs, but not delete them |
| Victor | Acme Corp | viewer | Read-only: watch the UI lock features |
| Grace | Globex Inc | owner | A completely separate tenant |
| Casey | Acme + Globex | member / admin | Switch organizations from the sidebar |

> The backend runs on Render's free tier, so the first request after a quiet period takes up to ~50 seconds while it wakes up. The login page shows the status. Demo data resets when the server restarts.

## Features

- **Multi-tenancy**: organizations, memberships and an org switcher. One user can belong to many orgs with a different role in each.
- **Tenant isolation everywhere**: every query is scoped by `orgId`, including AI retrieval. Another tenant's IDs return `404`, not `403`, so nothing leaks.
- **RBAC**: owner, admin, member and viewer, defined in one permission map. Roles are re-read from the database on every request, so a demotion takes effect instantly.
- **AI assistant per workspace**: BM25-style retrieval over the workspace's documents, then Gemini or Llama 3.3 (Groq) answers *only* from those documents, with `[1]` `[2]` citations. With no API key it falls back to extractive answers, so the demo always works.
- **Cost guardrails**: monthly AI quota per workspace, per-route rate limits, and input validation with length caps.
- **Audit log** of sign-ins, document changes, member changes and AI requests.
- **API docs**: an OpenAPI/Swagger UI generated from the code.
- **Tested**: 19 Jest tests, including end-to-end tests that prove isolation and RBAC.
- **Modern Angular**: standalone components, signals, zoneless change detection, lazy-loaded routes and the new control flow.

<p align="center"><img src="docs/assistant.png" alt="AI assistant answering with sources" width="900"></p>

## How tenant isolation works

```mermaid
sequenceDiagram
  participant W as Angular app
  participant G as TenantGuard (global)
  participant DB as Database
  participant S as Service
  W->>G: Request + JWT { sub: userId, orgId }
  G->>G: Verify signature and expiry
  G->>DB: Load membership (userId, orgId)
  DB-->>G: role = member (live, not from the token)
  G->>G: Check route permission, e.g. docs:write
  G->>S: req.tenant = { userId, orgId, role }
  S->>DB: SELECT ... WHERE orgId = :orgId
  DB-->>W: Only this tenant's rows
```

1. **One global guard** ([`tenant.guard.ts`](api/src/common/tenant.guard.ts)) authenticates, resolves the tenant and authorizes every route. Routes opt *out* with `@Public()`, never in, so new endpoints are secure by default.
2. **The token only says who and where.** The role comes from the database on each request, so a removed member is locked out even with a valid token.
3. **Services always filter by `orgId`.** There is no repository call in the codebase without it. See [`docs.service.ts`](api/src/docs/docs.service.ts).
4. **The AI can only see what the tenant can see.** Retrieval runs over `WHERE orgId = :orgId` before anything reaches the LLM. See [`ai.service.ts`](api/src/ai/ai.service.ts).

### Proven by tests

```
✓ only lists documents from your own organization
✓ returns 404 for another tenant's document id, even if you know it
✓ the AI assistant never cites another tenant's documents
✓ blocks switching into an organization you do not belong to
✓ lets a multi-org user switch and see the other tenant
✓ viewers cannot create documents
✓ members can create but not delete documents
✓ members cannot manage members or read the audit log
✓ role changes apply immediately, without a new token
✓ nobody can change or remove the owner
✓ records actions in the audit log
✓ rejects unknown fields and bad input
```

## Architecture

```
tenantly/
├── api/                      NestJS 11 + TypeORM
│   ├── src/common/           roles & permission map, TenantGuard, @Tenant() decorator
│   ├── src/auth/             login, register (creates org + owner), /me, org switch
│   ├── src/orgs/             members, invites, role changes, stats
│   ├── src/docs/             tenant-scoped knowledge base CRUD
│   ├── src/ai/               retrieval, Gemini/Groq providers, quotas, demo fallback
│   ├── src/audit/            audit log
│   ├── src/seed/             demo tenants: Acme Corp and Globex Inc
│   └── test/                 unit + e2e tests (Jest, Supertest)
├── web/                      Angular 20 (standalone, signals, zoneless)
│   └── src/app/{core,pages}  session store, HTTP interceptor, lazy routes
├── render.yaml               backend deploy blueprint
└── .github/workflows/        CI (tests + builds) and GitHub Pages deploy
```

**Database:** with `DATABASE_URL` set, it uses PostgreSQL. Without it, it runs an in-memory SQLite (sql.js) for zero-cost demos. No code changes are needed to switch.

## Run locally

```bash
# API: http://localhost:3000 (Swagger at /api/swagger)
cd api && npm install && npm run dev

# Web: http://localhost:4200
cd web && npm install && npm start

# Tests
cd api && npm test
```

### Environment variables (api)

| Variable | Default | Purpose |
|---|---|---|
| `JWT_SECRET` | dev value | Token signing secret (**set in production**) |
| `DATABASE_URL` | *(none)* | PostgreSQL URL. Omit it for the in-memory demo DB |
| `WEB_ORIGIN` | `http://localhost:4200` | Allowed CORS origin(s), comma-separated |
| `GEMINI_API_KEY` / `GROQ_API_KEY` | *(none)* | Enables real LLM answers. Both have free tiers |
| `AI_PROVIDER` | `auto` | `auto`, `gemini`, `groq` or `demo` |
| `AI_MONTHLY_QUOTA` | `100` | AI requests per workspace per month |

## Deploy

- **Frontend:** pushing to `main` builds Angular and publishes it to GitHub Pages ([workflow](.github/workflows/deploy-web.yml)).
- **Backend:** Render → *New* → *Blueprint* → pick this repo. [`render.yaml`](render.yaml) configures everything; add a Gemini or Groq key in the dashboard for real AI.

## Production next steps

pgvector embeddings for semantic search · email invites with signed links · refresh tokens · Postgres row-level security as defence in depth · streaming AI responses · per-tenant billing with Stripe.

---

Built by **[Usama Ijaz](https://usama11221.github.io)**, Senior Full Stack & AI Engineer. Available for projects and remote roles: [usamaijazksr@gmail.com](mailto:usamaijazksr@gmail.com)
