# Profile: ts-fullstack

TypeScript everywhere, pnpm monorepo, React + Vite frontend, Node HTTP API
(Express/Fastify/Hono), PostgreSQL, OpenAPI as contract.
The profile illustrates a layered application layout. Each project selects and
configures its runtime and tooling.

## Monorepo

```
.
├── AGENTS.md                     constitution (from templates/AGENTS.md)
├── CLAUDE.md                     "@AGENTS.md"
├── apps/
│   ├── web/                      frontend (React + Vite)
│   └── api/                      backend (HTTP API)
├── packages/
│   ├── api-spec/                 openapi.yaml + codegen config (single source of truth)
│   ├── api-client/               GENERATED: typed client + React Query hooks
│   ├── api-schemas/              GENERATED: Zod validators for requests/responses
│   ├── db/                       migrations/, migration runner, ORM schema (types only), seeds
│   └── <domain-engine>/          optional: pure domain library shared by apps (e.g. calculations)
├── docs/                         see standards/core/06-documentation.md
├── .framework/                   config.json, approved-dependencies.json, action-pins.json
├── .github/                      workflows/, CODEOWNERS, pull_request_template.md
├── eslint.config.mjs             createConfig() from @86k/ai-framework/eslint
├── pnpm-workspace.yaml
└── tsconfig.base.json            strict: true
```

## Frontend — `apps/web/src`

```
src/
├── app/                          router, providers, app shell wiring
├── styles/tokens.css             design tokens (semantic names only)
├── shared/
│   ├── ui/                       base components (Button, Input, Table…) — presentation only
│   ├── patterns/                 product blocks (PageHeader, DataTable, EmptyState…)
│   ├── layout/                   shell: sidebar, topbar, auth layout
│   └── lib/                      cross-cutting hooks/helpers (current user, formatters, URL state, errors)
└── features/
    └── <feature>/                one folder per functional area (kebab-case)
        ├── domain/               RULES — pure functions + tests (no React, no API, no browser)
        │   ├── <feature>.ts
        │   └── <feature>.test.ts
        ├── hooks/                LOGIC — use<Feature>Page.ts: generated query hooks, URL state, derived values, actions
        ├── components/           PRESENTATION — props in, markup out; local UI state only
        └── <Feature>Page.tsx     COMPOSITION — calls the page hook, composes components (~80 lines)
```

| Layer | May | May not |
|---|---|---|
| `domain/` | compute, filter, format, build texts | import React, call the API, read browser/env/clock |
| `hooks/` | use generated hooks, React Query, router/URL state, toasts | contain markup |
| `components/` | render props, hold local UI state (dialog open, row selected) | call the API, read data contexts |
| `*Page.tsx` | call the page hook and compose | contain rules or direct calls |

The page hook returns **one object**. The notes example returns query state and
list rows. Larger features can return filters, counts and actions in the same
object. Components receive the data they need as props.

Styling: only semantic design tokens (`text-muted`, `bg-surface`), never raw palette
colours or arbitrary values in feature code. Missing blocks are added to
`shared/patterns/` and to the component showcase.

## Backend — `apps/api/src`

```
src/
├── app.ts                        HTTP app wiring: middlewares, routers, error handler
├── index.ts                      process entry: config, server start, graceful shutdown
├── config/                       env parsing + validation (the only place reading process.env)
├── middlewares/                  auth/session, request validation, correlation id, error envelope, CORS
├── routes/                       HTTP adapters, one file per resource: parse → authorize → service → map
├── services/                     use cases: orchestrate domain + repositories, own transactions
├── domain/                       pure business rules + tests
├── repositories/                 data access only (ORM / SQL), one file per aggregate
├── jobs/                         background workers (idempotent, with lease/fencing)
├── integrations/                 adapters to external systems (email, storage, AI providers)
└── lib/                          small technical helpers (dates, pagination, ids)
```

Request flow:

```
route ──validate(schema)──► authorize(user, resource) ──► service.useCase(input, ctx)
                                                             ├─► domain.pureRules(...)
                                                             └─► repository.query(tx, ...)
route ◄── map to response DTO (contract) ◄────────────────────┘
```

| Layer | May import | May not import |
|---|---|---|
| `routes/` | services, middlewares, generated schemas | repositories, ORM/driver |
| `services/` | domain, repositories, integrations | HTTP framework, routes |
| `domain/` | other domain modules | anything with I/O, framework, env |
| `repositories/` | ORM/driver, db package | routes, services, HTTP framework |

These boundaries are enforced by `createConfig()` (layer rules in `eslint/layers.mjs`).

## Conventions

| Topic | Choice |
|---|---|
| TypeScript | `strict: true`, `noUncheckedIndexedAccess: true`, no `any`, no non-null `!` |
| Lint | `createConfig({ typed: true })` in CI |
| Validation | Zod schemas generated from OpenAPI (Orval or equivalent) |
| Data fetching | TanStack Query hooks generated from OpenAPI, used only in `hooks/` |
| Dates | ISO strings at the boundary, `Temporal`/`date-fns` inside; inject `now` |
| Money | integer cents in code and DB (`bigint`/`integer`), formatted only in UI |
| Tests | Vitest or `node:test` for units, real Postgres in a container for integration, Playwright for e2e |
| Package manager | pnpm with workspace catalogs; `--frozen-lockfile` in CI |

## Commands every project exposes

```
pnpm run typecheck
pnpm run lint            # eslint (complexity, naming, boundaries, docs comments)
pnpm run test            # unit + integration
pnpm run test:e2e
pnpm run codegen         # regenerate client and schemas from the contract
pnpm run db:migrate
pnpm exec 86k-check all  # docs, dependencies, secrets, ci-policy
```

These names are part of the profile so that `AGENTS.md` and skills can rely on them.
