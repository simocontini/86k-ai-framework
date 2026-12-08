---
name: adopt-keel
description: Bring Keel into an existing repository that already has code - install the framework, map the current architecture and conventions into docs/architecture.md and AGENTS.md, set the dependency baseline and plan the gaps, without rewriting working code. Use when the user wants Keel in a project that was not created from the Keel starter.
---

# Adopt Keel in an existing project

Rules: `docs/getting-started.en.md` (sections 1–4), `standards/core/06-documentation.md` (DOC-9), `08-dependencies.md` (DEP-1). For a new product use `bootstrap-mvp` instead. Ideas from the BMad Method document-project workflow (MIT) and Claude Code `/init`.

Work on a branch (`chore/adopt-keel`). Do not move, rename or rewrite product code in this task: adoption documents what exists and plans the changes.

## 1. Read the project
1. Read the README, the package manifests, the lockfile type, CI workflows, existing agent files (`AGENTS.md`, `CLAUDE.md`, `.cursor/rules`, `.github/copilot-instructions.md`, `replit.md`) and any docs folder.
2. Map what exists: apps and packages, runtime and frameworks, entry points (routes, jobs, CLI), data access and migrations, API description if any, tests and how they run, build and deploy.
3. Read two or three representative features end to end to learn the real conventions: folders, naming, error handling, test style.

## 2. Install the framework
Ask the user before adding the dependency (SEC-A2), then follow the getting started guide: install `@keel/ai-framework` pinned to a release, run `pnpm exec keel init --dry-run`, show the diff, then `keel init` (with `--no-gates` when the user wants the CI gates later). The installer keeps existing values and reports conflicts: report them, do not overwrite.

## 3. Write the map
1. Create `docs/architecture.md`: components and their responsibility, directory map, data flow of one request, where business rules live today, external services, how to run, test and deploy. Only facts you read, each with its path; mark guesses as questions.
2. Compare with the profile's directory map (`standards/profiles/<profile>/structure.md`) and list the differences in a "Gaps" section: missing layers, logic in routes or components, missing tests, no API contract. Do not fix them here.
3. Fill the "Project details" section of `AGENTS.md`: the product in one sentence, users, domain invariants, a link to `docs/architecture.md`, how to run the app and the tests, and conventions that differ from the profile. Move rules from the old agent files into `AGENTS.md` and leave the adapters as pointers (`keel status` shows them).
4. Add domain terms to `docs/glossary.md`.

## 4. First checks
```sh
pnpm exec keel-check dependencies --init     # current dependencies as the approved baseline
pnpm exec keel status
pnpm exec keel-check all --base origin/main
pnpm run lint
```
Record what fails. Lint errors on legacy code are never silenced with disables: list them for `refactor-complexity`, or propose a path-scoped exception backed by an ADR with an expiry date (`write-adr`).

## 5. Hand over
Commit, push and open a PR with the map, the gaps and the check results. Propose the order for closing the gaps, each as its own feature or refactor with `write-spec` or `refactor-complexity`. Existing features get a spec in `docs/features/` when they are next changed (DOC-3), not all at once.
