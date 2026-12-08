# 0008 — Generate and verify API artifacts from OpenAPI

**Status** Accepted · **Date** 2026-12-08

The TypeScript profile uses a single OpenAPI 3.1 file as its contract. The framework generates declarations, validators and a fetch client for the supported JSON HTTP profile. The API gate validates the spec and examples, re-generates artifacts for comparison, checks a fresh inventory of real backend registrations and uses a pinned oasdiff release to enforce API compatibility and versioning.

Consumers choose their backend framework and supply the inventory at test time. The inventory stores the method, path template and operation ID from each registered handler. It stays out of version control.

See the [API standard](../../standards/core/10-api-contracts.md) and the [English](../getting-started.en.md#8-design-and-verify-the-api) and [Italian](../getting-started.it.md#8-progettare-e-verificare-lapi) guides. API-1, API-2, API-5, API-10.
