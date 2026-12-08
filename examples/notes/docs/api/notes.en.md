# Notes API

The Notes operations are defined in the [OpenAPI contract](../../packages/api-spec/openapi.yaml). Every operation uses a tenant-scoped session. Lists use a bounded page and an optional continuation cursor. Writes accept the title DTO, and errors use Problem Details. The web feature consumes the generated client from the contracts workspace.

Refer to the [feature specification](../features/notes.md) for role and test coverage.
