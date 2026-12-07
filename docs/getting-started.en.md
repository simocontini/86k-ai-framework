# Getting started

Adopting the framework in a project (v0.1, manual steps; an `init` command arrives in v0.2).

## 1. Install
```
pnpm add -D "@86k/ai-framework@github:simocontini/86k-ai-framework#v0.1.0" eslint typescript
```
CI needs read access to the private repository (deploy key or a fine-grained token).

## 2. Copy the templates
| From `node_modules/@86k/ai-framework/templates/` | To the project |
|---|---|
| `AGENTS.md` | `AGENTS.md` — fill the project paragraph and project-specific rules |
| `CLAUDE.md` | `CLAUDE.md` |
| `eslint.config.mjs` | `eslint.config.mjs` |
| `framework/*` | `.framework/` |
| `github/workflows/ci.yml` | `.github/workflows/ci.yml` |
| `github/pull_request_template.md` | `.github/pull_request_template.md` |
| `github/CODEOWNERS` | `.github/CODEOWNERS` (replace `@OWNER/tech-leads`) |
| `adr/0000-template.md` | `docs/adr/0000-template.md` |

Replit: keep `replit.md` short and make its first line `Read AGENTS.md first: it is the project constitution.`
Skills: copy `skills/*` to `.agents/skills/` (Replit, Codex) and `.claude/skills/` (Claude Code) until the plugin ships.

## 3. Add the scripts the profile expects
`typecheck`, `lint` (`eslint .`), `test`, `test:e2e`, `codegen`, `db:migrate` in the root `package.json`.

## 4. First run on an existing codebase
```
pnpm exec 86k-check dependencies --init     # approve current dependencies as baseline
pnpm exec 86k-check all --base origin/main
pnpm run lint
```
Lint errors on legacy code: do **not** disable rules. Either fix them (skill `refactor-complexity`)
or add a path-scoped exception in `eslint.config.mjs` backed by an ADR with an expiry date.

## 5. Protect main
Branch protection on `main`: require the `CI / verify` check, one approving review, CODEOWNERS review.

## Gates reference
| Command | Blocks when |
|---|---|
| `86k-check ci-policy` | workflows use tags instead of SHAs, extra permissions, privileged events, forwarded secrets, `continue-on-error`, or miss a required command |
| `86k-check dependencies` | a dependency was added without an approval entry (`--verify-registry` also checks it exists on npm) |
| `86k-check docs` | source changed without docs and without `Docs-Impact: none - <reason>` |
| `86k-check secrets` | added lines look like credentials, or key/env files are committed (`--all` scans the whole repo) |
| `eslint` | complexity, size, naming, layer boundaries, missing JSDoc, unsafe constructs |
