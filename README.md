# 86k AI framework

Shared development framework for teams that build software with AI coding agents
(Claude Code, Codex, Replit Agent, Cursor, Copilot). One set of rules, procedures
and **blocking gates** so that every project and every tool follows the same
architecture, naming, complexity, security and documentation practices.

🇮🇹 [Versione italiana](README.it.md)

## Principles
1. **One source of truth across tools** — `AGENTS.md` + Agent Skills, thin adapters per tool ([ADR-0001](docs/adr/0001-cross-tool-open-standards.md)).
2. **Enforcement first** — every MUST has a gate and gates block ([ADR-0002](docs/adr/0002-enforcement-first-blocking-gates.md)).
3. **Same workflow for humans and agents** — classify, specify, test first, implement, verify, document, human review ([workflow](docs/methodology/workflow.en.md)).
4. **Versioned like code** — git tags, semver, changelog ([ADR-0003](docs/adr/0003-distribution-and-languages.md)).

## What is inside

| Layer | Path | Content |
|---|---|---|
| Constitution | `templates/AGENTS.md` | Principles and hard rules every project starts from |
| Standards | `standards/` | Rules with stable IDs: ARC, NAM, CPX, CMT, TST, DOC, SEC, DEP, GIT, API, DB, ERR; profile `ts-fullstack` with FE/BE folder structure |
| Methodology | `docs/methodology/` | State-machine workflow, task classes S/M/L, Definition of Done |
| Skills | `skills/` | `new-feature`, `new-endpoint`, `new-migration`, `refactor-complexity`, `update-docs`, `security-review`, `write-adr` |
| Enforcement | `eslint/`, `checks/`, `bin/` | ESLint preset (complexity, size, naming, layer boundaries, JSDoc) and `86k-check` gates (ci-policy, dependencies, docs, secrets) |
| Templates | `templates/` | CI workflow, PR template, CODEOWNERS, ADR template, `.framework/` config |

## Quick start
See [docs/getting-started.en.md](docs/getting-started.en.md).

```
pnpm add -D "@86k/ai-framework@github:simocontini/86k-ai-framework#v0.1.0" eslint typescript
pnpm exec 86k-check all --base origin/main
```

```js
// eslint.config.mjs
import { createConfig } from "@86k/ai-framework/eslint";
export default createConfig({ typed: true, tsconfigRootDir: import.meta.dirname });
```

## Roadmap
- **v0.1** (this release) — standards, methodology, skills, ESLint preset, `86k-check`, templates.
- **v0.2** — `86k init` installer; adapters (Claude Code plugin + marketplace with hooks, Codex, Replit, Cursor, Copilot); first adoption on Laboria.
- **v0.3** — blueprints: devcontainer/docker-compose with Postgres, project template, optional IaC through ADR; contract/migration CI templates.

## Development
```
pnpm install --frozen-lockfile
pnpm run lint
pnpm run test
node bin/86k-check.mjs all --base origin/main
```
Rules for changing the framework: [AGENTS.md](AGENTS.md).
