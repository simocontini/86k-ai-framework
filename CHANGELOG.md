# Changelog

All notable changes to this framework. Format: Keep a Changelog; versioning: SemVer
(rule IDs, config keys and CLI flags are the public API).

## [0.1.0] - 2026-12-07

### Added
- Standards with stable IDs: ARC, NAM, CPX, CMT, TST, DOC, SEC (incl. AI-agent rules), DEP, GIT, API, DB, ERR.
- Profile `ts-fullstack` with frontend and backend folder structures and layer tables.
- Methodology: state-machine workflow, task classes S/M/L, Definition of Done (EN + IT).
- Skills: new-feature, new-endpoint, new-migration, refactor-complexity, update-docs, security-review, write-adr.
- ESLint preset `createConfig()`: cognitive complexity ≤ 15, size limits, naming convention (boolean prefixes in typed mode), layer boundaries, custom rules `86k/filename-case` and `86k/require-doc-comment`.
- `86k-check` CLI with gates `ci-policy`, `dependencies` (approval file, `--init`, `--verify-registry`), `docs` (with `Docs-Impact` waiver), `secrets` (`--all`).
- Templates: AGENTS.md constitution, CLAUDE.md, CI workflow, PR template, CODEOWNERS, ADR template, `.framework/` config.
- ADR-0001 cross-tool standards, ADR-0002 blocking gates, ADR-0003 distribution and languages.
