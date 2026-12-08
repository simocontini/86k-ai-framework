# API — Design-first HTTP contracts

| ID | Rule | Enforcement |
|---|---|---|
| API-1 | Each endpoint starts in `packages/api-spec/openapi.yaml` before implementation. This OpenAPI 3.1 file is the canonical contract. | feature review, `keel check api` |
| API-2 | Run `keel codegen` to generate types, request and response validators, and the fetch client in `packages/contracts/src/generated`. Generated files come from the contract and are checked in. | `keel codegen --check` and `keel check api` |
| API-3 | Authenticate, validate path, query, header and body inputs with generated validators, authorize the record, then call the service. Validate replies in the generated client. | integration tests |
| API-4 | Return `application/problem+json` for declared 4xx/5xx errors. Use a stable `type` URI, `title`, numeric `status` matching the HTTP status, and safe `detail`. Clients branch on `type`. | contract lint, example validation, integration tests |
| API-5 | Incompatible changes require a new API version. Compare the contract against the PR merge base with oasdiff. Advance the major version for a stable API, or the minor version before 1.0. | `keel check api` |
| API-6 | Give each operation a unique verb-first camelCase `operationId`, summary, effective authentication and its exact response statuses. Include a validated example per response body. | contract lint, example validation |
| API-7 | List operations declare cursor and limit query parameters and bound the response items. Validate the range, bind cursor state to its query and tenant, and document defaults and end-of-list behaviour. Bound input lengths and collection sizes. | contract lint, integration tests |
| API-8 | Represent money as integer minor units or decimal strings. Use ISO dates and RFC 3339 timestamps. | review |
| API-9 | Use domain names consistently (NAM-7). Use plural kebab-case resource segments and camelCase path parameters. Start resource paths at `/api/vN`. | contract lint |
| API-10 | The integration test inventory must enumerate actual registered methods, path templates and operation IDs. Match the inventory and the contract in both directions. | `keel check api` |
| API-11 | Use HTTP method semantics for idempotent operations. When a POST or PATCH needs safe retry, declare `x-keel-idempotent: true`, require `Idempotency-Key`, scope keys to caller and operation, and document reuse and replay behaviour. | contract lint and review |

## TypeScript JSON HTTP profile

- Set `info.version` to SemVer. Use the major version for `vN` from version 1.0 onward and the minor version during initial development. Introduce a new path version when that breaking version advances.
- Declare bearer or session authentication on the operation or the document. For an intentionally public operation, declare an empty security array on the operation and document the reason.
- Describe request bodies as `application/json` and error bodies as `application/problem+json`. Response validation uses the declared status and media type. Use 200 for a reply with a body, 201 for creation and 204 for a successful empty response. Declare application-specific 400, 401, 403, 404, 409, 422, 429 and 5xx responses as applicable.
- Use internal JSON Pointers for shared schemas and operation components. The distributed generator supports Fetch-compatible JSON operations and scalar path, query and header parameters. HEAD and TRACE are outside this profile. Keep transport-specific extensions behind an approved profile if the project needs a different serialization.
- Tests build the real router and emit a fresh, untracked `.framework/routes.json` before the API gate. Test suites can use `writeRouteManifest` from `@keel/ai-framework/api` to write the report from an existing router adapter.
- Wire the generated client in `apps/web/src/shared/api` and call that module from feature hooks. Keep transport-only validation in the generated contract.
