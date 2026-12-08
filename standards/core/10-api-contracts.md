# API — Contracts

| ID | Rule | Enforcement |
|---|---|---|
| API-1 | Contract-first: the OpenAPI document is changed **before** the implementation, in the same PR. | review (workflow state 2) |
| API-2 | Clients, types and validators are generated from the contract. Change the contract to update generated files. CI checks the examples and fails when generated files are stale. | CI (`pnpm run codegen --check` or equivalent) |
| API-3 | The server validates every request with the generated schema before the handler runs (after authentication). | tests |
| API-4 | One error envelope everywhere: `{ code, message, details?: [{ path, message }] }`. Clients branch on `code`, never on `message`. | tests |
| API-5 | Breaking changes (removed/renamed field, narrower input, new required field, changed meaning) require a new version or an expand/contract migration and a CI compatibility check against the base branch. | CI + review |
| API-6 | Every operation has `operationId` (verb-first camelCase), summary, auth requirements, at least one example per response, and all error responses it can return. | contract lint |
| API-7 | Lists are paginated (cursor preferred) with a maximum page size; strings and arrays have maximum lengths. | contract lint + review |
| API-8 | Money is an integer in minor units or a decimal string, never a float; dates are ISO-8601 `YYYY-MM-DD`, timestamps RFC 3339 with offset. | review |
| API-9 | Resource and field names follow `NAM-7`: same concept, same name as in the domain. | review |

The `new-endpoint` skill implements the full sequence.
