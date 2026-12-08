# Profile: ts-fullstack

This profile describes the directory and import layout for a TypeScript backend and frontend with a shared OpenAPI contract. Projects select their own HTTP framework, frontend runtime and database wiring.

Use the [directory and dependency map](structure.md). The root `AGENTS.md` governs the feature workflow.

| Topic | Convention |
|---|---|
| TypeScript | Strict mode, checked indexed access, no implicit or explicit any |
| Lint | Typed `createConfig` with the project tsconfig |
| Contract | OpenAPI in `packages/api-spec`; generated artifacts in `packages/contracts` |
| Tests | Unit tests, disposable infrastructure for integration, browser E2E for critical flows |
| Package manager | Regenerate the pnpm lockfile after metadata changes, then use `--frozen-lockfile` |

```sh
pnpm run typecheck
pnpm run lint
pnpm run test
pnpm run test:e2e
pnpm run codegen
pnpm run db:migrate
pnpm exec keel-check all
```

`keel codegen` generates the contract artifacts. `keel check api` verifies contract integrity, route parity and version compatibility. See [API-1 through API-11](../../core/10-api-contracts.md). The project supplies the test runner, route inventory integration, browser tests and migration tool.
