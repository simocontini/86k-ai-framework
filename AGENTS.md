# AGENTS.md — 86k AI framework (this repository)

This repository **is** the framework. It applies its own rules to itself.

## Layout
- `standards/` — rules (English, stable IDs). `core/` is stack-agnostic, `profiles/` stack-specific.
- `skills/` — Agent Skills (`SKILL.md`), one folder per procedure.
- `eslint/` — ESLint preset (`createConfig`), custom rules in `eslint/rules/`.
- `checks/` + `bin/86k-check.mjs` — gates: `adapters`, `ci-policy`, `dependencies`, `docs`, `eslint-disables`, `rule-ids`, `secrets`.
- `installer/` + `bin/86k.mjs` — `86k init|sync|status`: installs rules, skills and tool adapters in a project.
- `.claude-plugin/marketplace.json` + `plugins/86k-guard/` — Claude Code marketplace and guard plugin (hooks).
- `templates/` — files copied into adopting projects.
- `docs/` — methodology and guides (`*.en.md` + `*.it.md`), ADRs in `docs/adr/` (English).
- `test/` — `node:test` suites; check tests build disposable git repos.

## Commands
```
pnpm install --frozen-lockfile
pnpm run lint
pnpm run test
node bin/86k-check.mjs all --base origin/main
```

## Rules for changes here
1. Every rule change updates: the standard file, the enforcement (eslint/checks) when automatable, tests, and `CHANGELOG.md`.
2. A new MUST needs either an automated check or an explicit `review` enforcement and a reason why it cannot be automated.
3. Code follows the same limits it imposes (complexity ≤ 15, JSDoc on exports, kebab-case files).
4. Zero new runtime dependencies without an entry in `.framework/approved-dependencies.json`.
5. Bilingual guides change in both languages in the same commit.
6. Breaking changes to rule IDs, config keys or CLI flags → major version and migration notes.
7. Plugin, marketplace and `package.json` versions move together (a test checks it). Validate with `claude plugin validate .`.
8. Never weaken a gate to make CI green (SEC-A3); never put real secrets in tests (build fakes at runtime).
