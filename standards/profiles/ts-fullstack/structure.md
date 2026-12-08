# TypeScript full-stack directory map

`keel init` creates the marked directories with one-line READMEs. Projects add their own runtime and implementation. An arrow in the diagram means a source layer may import the target in addition to its own modules. Type-only imports from contracts to pure UI code use the TypeScript `import type` syntax.

```mermaid
flowchart TD
  BE[Backend wiring] --> R[routes]
  BE --> M[middleware]
  BE --> S[services]
  BE --> RP[repositories]
  BE --> C[config]
  R --> M & S & D[backend domain] & K[contracts]
  M --> C & D & K
  S --> RP & D & DS[domain-shared]
  RP --> C & D & DB[db]
  D --> DS
  SPEC[api-spec] -. generates .-> K
  APP[web app] --> PAGE[feature page] & UI[shared ui] & LIB[shared lib]
  PAGE --> H[feature hooks] & COMP[feature components] & UI & LIB
  H --> FD[feature domain] & API[shared api] & LIB & K
  COMP --> FD & UI & LIB
  FD --> DS & LIB
  API --> K & LIB
  UI --> LIB
  LIB --> DS
  COMP -. types .-> K
  FD -. types .-> K
```

| Directory | Contains | Excludes | May import |
|---|---|---|---|
| `apps/api/src` | App wiring supplied by the project | Use cases and queries in wiring | Backend layers used to compose the API |
| `apps/api/src/routes` | Request parsing, authorization, service calls and DTO mapping | Queries, business rules and storage SDKs | Middleware, services, domain types/rules for authorization, contracts |
| `apps/api/src/middleware` | Session, auth, validation and error mapping | Product orchestration and queries | Config, domain, contracts |
| `apps/api/src/services` | Use cases, repository interfaces consumed by services, and transactions | HTTP, rendering and direct queries | Domain, repositories, domain-shared |
| `apps/api/src/domain` | Pure backend rules and unit tests | Frameworks, I/O, clock, environment and transport | Domain-shared |
| `apps/api/src/repositories` | Data access implementations and interfaces | HTTP, presentation and use cases | Domain, config, db and storage drivers |
| `apps/api/src/config` | Validated environment and process configuration | Domain logic and data access | Independent modules and validation dependencies |
| `apps/web/src/app` | Routing, providers and composition | Queries, domain rules and feature internals | Feature public entries, shared/ui, shared/lib |
| `apps/web/src/features/<feature>` | One feature with its page, domain, hooks and components | Other features' internals and backend code | By sublayer below |
| `apps/web/src/features/<feature>/domain` | Pure transformations and feature rules | React, I/O, transport and browser globals | Domain-shared, pure shared/lib, contracts types |
| `apps/web/src/features/<feature>/hooks` | Query state, derived data and event handlers | Markup and backend code | Own feature domain, shared/api, shared/lib and contracts types or validators |
| `apps/web/src/features/<feature>/components` | Rendering from props and local display state | Transport, repository access and business logic | Own feature domain, shared/ui, shared/lib and contracts types |
| `apps/web/src/features/<feature>/*Page.tsx` | Page hook and component composition | Direct data fetching and business logic | Own hooks, components, shared/ui, shared/lib |
| `apps/web/src/shared/ui` | Reusable props-driven UI | Feature-specific behaviour and data fetching | Shared/lib |
| `apps/web/src/shared/api` | Client wiring, authentication transport and response handling | UI and business decisions | Contracts, shared/lib |
| `apps/web/src/shared/lib` | Pure reusable frontend helpers | HTTP, UI and feature code | Domain-shared |
| `packages/api-spec` | Canonical OpenAPI source, examples and contract tooling | API implementation | Contract tooling dependencies |
| `packages/contracts` | API types, request and response validators, and client generated from the contract | Business rules and database access | Runtime dependencies of generated artifacts |
| `packages/domain-shared` | Pure rules shared between browser and server | Network, environment, frameworks, transport types and persistence | Pure, platform-independent dependencies |
| `packages/db` | Migrations, database drivers and schema tooling | Product services, HTTP and UI | Database tooling dependencies |
| `docs/features` | Acceptance criteria, behaviour and feature tests referenced by name | Executable application code | Linked contract and ADRs |
| `docs/adr` | Architecture decisions | Executable application code | Linked standards and decisions |
| `docs/api` | Published API guidance for consumers | Duplicate canonical contract | Links to api-spec and generated documentation |

HTTP integration tests may assemble the real boundary with test doubles or a disposable database. See ARC-1, ARC-2, ARC-3, ARC-4, ARC-5, ARC-6, ARC-7 and ARC-8 for layer requirements.

`keel status` reports missing profile directories as errors and unexpected immediate directories under the app source and package roots as warnings. Record a deliberate extension in an ADR. `keel sync` refreshes framework files while keeping existing project directories and files.
