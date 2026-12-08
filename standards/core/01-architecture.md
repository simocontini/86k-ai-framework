# ARC — Architecture and separation of concerns

Goal: data, logic and presentation live in separate layers with one-way
dependencies, so each part can be read, tested and replaced on its own.

## Layers

```
presentation  →  application (use cases)  →  domain (pure rules)
                         ↓
                   data access (repositories)
```

Dependencies point inward: outer layers may import inner ones, never the reverse.
The domain imports nothing but other domain code and the language standard library.

| ID | Rule | Enforcement |
|---|---|---|
| ARC-1 | Business rules MUST live in `domain/` as pure functions: no framework, no I/O, no network, no browser APIs, no environment reads, no clock reads (pass `now` as a parameter). | eslint (layer boundaries) + review |
| ARC-2 | Product data access MUST go through `repositories/`. The `db` package can own shared drivers, schema and migration tooling. | eslint |
| ARC-3 | HTTP handlers (`routes/`) MUST only parse input, authorize, call one service and map the result. No business rules, no queries. | eslint + review |
| ARC-4 | Services (`services/`) orchestrate domain functions and repositories and own transactions. They MUST NOT import the HTTP framework. | eslint |
| ARC-5 | UI components MUST receive data through props. Data fetching and mutations live in hooks; components MUST NOT call the API. | eslint |
| ARC-6 | A page/screen file only composes: it calls the page hook and renders components (target ≤ 80 lines). | eslint (size) + review |
| ARC-7 | Organize by feature first (`features/<feature>/…`), then by layer inside the feature. Shared code goes to `shared/` only when used by ≥ 2 features. | review |
| ARC-8 | The API contract (OpenAPI or equivalent) is the single source of truth between frontend and backend; clients and validators are generated from it, never hand-written. | `API-*` + CI freshness check |
| ARC-9 | Authorization MUST be decided server-side on every request; the UI only hides what the server already refuses. | review + tests |
| ARC-10 | Configuration is read once at startup in `config/`, validated, and passed down. Code outside `config/` MUST NOT read `process.env` (or equivalent). | eslint (domain) + review |
| ARC-11 | Every significant architectural choice (new layer, new infrastructure, new cross-cutting library, deviation from a MUST) needs an ADR. | review (PR template) |

## Why

- Pure domain functions are the cheapest code to test and the safest for agents to change.
- One-way dependencies keep the blast radius of a change predictable.
- Thin routes and thin pages make the flow readable in one screen.

Concrete folder trees for each stack are in the profile, e.g.
[profiles/ts-fullstack/README.md](../profiles/ts-fullstack/README.md).
