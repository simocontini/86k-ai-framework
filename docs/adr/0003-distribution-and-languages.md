# 0003 — Distribution through git tags; English rules, bilingual guides

**Status:** Accepted · **Date:** 2026-12-07 · **Deciders:** @simocontini

## Context
Projects must consume the same framework version and upgrade deliberately. The team works in Italian;
code and AI tooling work best in English.

## Decision
1. The repository is one npm package, `@86k/ai-framework`, consumed from git with a tag:
   `"@86k/ai-framework": "github:simocontini/86k-ai-framework#v0.1.0"`. Publishing to a registry can come later without changing imports.
2. Semantic versioning: rule IDs, config keys and CLI flags are the public API; removing or tightening a gate is a major or minor change announced in `CHANGELOG.md`.
3. Language: code, identifiers, rules (`standards/`), skills and ADRs in English. User guides and methodology in English and Italian (`*.en.md`, `*.it.md`), updated together.
4. Core rules are stack-agnostic; stack choices live in profiles (first profile: `ts-fullstack`).

## Consequences
- Consumers need git access to the private repository (deploy key or token in CI).
  *Update 2026-12-08:* the repository is public. Consumers install over HTTPS (`git+https://…#vX.Y.Z`) with no key or secret.
- Claude Code plugin marketplace and per-tool adapters are distributed from the same repository (planned v0.2).

## Rules affected
DOC-8, NAM (English identifiers).
