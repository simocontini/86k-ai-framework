# 0007 — Product-free profile layout

**Status** Accepted · **Date** 2026-12-08 · **Updates** ADR-0005

The TypeScript profile installs directory placeholders, a TypeScript configuration and the quality toolchain. Each adopting project supplies its product code and runtime. The Notes reference lives in `examples/notes` and only the framework repository's tests use it. It is excluded from the packed framework.

The historical `ts-fullstack-skeleton` name remains available as an alias. Existing copies of the reference code stay with the consuming project. Status checks the profile directories. Sync keeps project-owned files in place.

See the [directory map](../../standards/profiles/ts-fullstack/structure.md), the [English guide](../getting-started.en.md) and the [Italian guide](../getting-started.it.md). ARC-2, ARC-7, DOC-9.
