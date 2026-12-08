# Getting started

## 1. Install the package

Use Node.js 22.18 or later and an SSH identity with read access to the private
framework repository. Install the framework with ESLint 9 and TypeScript 5.9
from the project root once the `v0.4.0` tag is published.

```sh
pnpm add -D "@86k/ai-framework@git+ssh://git@github.com/simocontini/86k-ai-framework.git#v0.4.0" "eslint@^9.39.5" "typescript@~5.9.3"
```

Before the tag is published, pin the same URL to the full commit SHA of a
framework revision you can fetch. Replace `FULL_COMMIT_SHA` in the command.

```sh
pnpm add -D "@86k/ai-framework@git+ssh://git@github.com/simocontini/86k-ai-framework.git#FULL_COMMIT_SHA" "eslint@^9.39.5" "typescript@~5.9.3"
```

### Private repository access in GitHub Actions

1. Generate a dedicated Ed25519 key pair with an empty passphrase for this CI job.
   In `86k-ai-framework`, add the public key under **Settings → Deploy keys** with **Allow write access**
   unchecked. [GitHub deploy key instructions](https://docs.github.com/en/authentication/connecting-to-github-with-ssh/managing-deploy-keys)
2. In the consuming repository, store the private key as
   `FRAMEWORK_DEPLOY_KEY` under **Settings → Secrets and variables → Actions**.
   Keep the key and its value out of Git and logs. Use the secret only in jobs
   that run trusted code, and keep it out of fork builds.
   [GitHub Actions secret instructions](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets)
3. Copy the official `github.com` Ed25519 host key entry into the consuming
   repository at `.github/ssh/github-known-hosts`. Review and commit that public
   entry with the workflow. [GitHub SSH host keys and fingerprints](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/githubs-ssh-key-fingerprints)

In the trusted Ubuntu job, use this install step after checkout and pnpm setup.
It writes the private key to a runner-only file for the duration of the step
and requires a match against the pinned host key.

```yaml
- name: Install
  shell: bash
  env:
    FRAMEWORK_DEPLOY_KEY: ${{ secrets.FRAMEWORK_DEPLOY_KEY }}
  run: |
    set +x
    : "${FRAMEWORK_DEPLOY_KEY:?Configure the FRAMEWORK_DEPLOY_KEY Actions secret}"
    key=$(mktemp "$RUNNER_TEMP/86k-deploy-key.XXXXXX")
    trap 'rm -f -- "$key"' EXIT
    chmod 600 "$key"
    printf '%s\n' "$FRAMEWORK_DEPLOY_KEY" > "$key"
    unset FRAMEWORK_DEPLOY_KEY
    export GIT_SSH_COMMAND="ssh -F /dev/null -i \"$key\" \
      -o BatchMode=yes -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes \
      -o UserKnownHostsFile=\"$PWD/.github/ssh/github-known-hosts\" -o GlobalKnownHostsFile=/dev/null"
    pnpm install --frozen-lockfile
```

The framework's own `consumer-smoke` job installs a package packed from its
current checkout, so that job can run before the release tag exists.

## 2. Run the installer
```
pnpm exec 86k init                                   # all tools, profile ts-fullstack, gates on
pnpm exec 86k init --tools claude,codex,replit       # only some tools
pnpm exec 86k init --no-gates                        # adoption first, CI gates later
pnpm exec 86k init --dry-run                         # show what would change
```

| Created | Kind |
|---|---|
| `AGENTS.md`, `CLAUDE.md`, `CHANGELOG.md`, `docs/glossary.md`, `.github/pull_request_template.md` | owned: created once, then yours |
| `eslint.config.mjs`, `.framework/config.json`, `approved-dependencies.json`, `action-pins.json`, `.github/workflows/ci.yml`, `.github/CODEOWNERS` | owned, only with gates |
| `.framework/standards/`, `.framework/methodology/`, `.framework/templates/adr/` | managed: vendored rules |
| `.agents/skills/*` (Codex, Cursor, Copilot, Replit), `.claude/skills/*` (Claude Code) | managed: skills |
| `.cursor/rules/86k-framework.mdc`, `.github/copilot-instructions.md` (generated from AGENTS.md) | managed: adapters |
| `.claude/settings.json` (keys merged), first line of `replit.md` | adapters |
| `.framework/lock.json` | version, tools and hashes of managed files |

Fill in the project paragraph and project-specific rules in `AGENTS.md` and
replace `@OWNER/tech-leads` in `CODEOWNERS`. Check that the scripts your profile
expects are available (`typecheck`, `lint`, `test`, `test:e2e`, `codegen`,
and `db:migrate`). The `ts-fullstack-skeleton` blueprint provides starter scripts.

## 3. Claude Code guard plugin
`86k init --tools claude` enables the `86k-guard` plugin from the `86k` marketplace in `.claude/settings.json`.
After trusting the folder each contributor installs it once:
```
claude plugin install 86k-guard@86k --scope project
```
Hooks: lint every edited file (errors go back to Claude), deny `eslint-disable`/`@ts-ignore`, skipped tests,
`--no-verify`, schema push, `curl | sh`, writes to `.env`/keys and to managed files; ask before adding dependencies,
force pushes and edits to gate configuration. Other tools rely on the CI gates.

## 4. First run on an existing codebase
```
pnpm exec 86k-check dependencies --init     # approve current dependencies as baseline
pnpm exec 86k-check all --base origin/main
pnpm run lint
```
Lint errors on legacy code: do **not** disable rules. Fix them (skill `refactor-complexity`) or add a
path-scoped exception in `eslint.config.mjs` backed by an ADR with an expiry date.

## 5. Upgrade
```
pnpm add -D "@86k/ai-framework@git+ssh://git@github.com/simocontini/86k-ai-framework.git#vX.Y.Z"
pnpm exec 86k sync        # rewrites managed files; owned files untouched
pnpm exec 86k status
```
Read the framework `CHANGELOG.md` before updating. The installed package supplies
the new ESLint preset and checks. `86k sync` refreshes the managed rules, skills
and tool adapters. Review and commit the diff.

For a security fix in an already copied blueprint, install the new version into
a temporary project with the same blueprint. Compare the affected files, port
the fix into your project with its regression test, and run the relevant checks.
Preserve existing application customizations and keep applied database migrations
immutable (DB-1).

## 6. Protect main
Branch protection on `main`: require the `CI / verify` check, one approving review, CODEOWNERS review.

## 7. Blueprints (optional starting points)
```
pnpm exec 86k blueprints                                  # list
pnpm exec 86k init --blueprints ts-fullstack-skeleton,devcontainer,ci-contract-db
pnpm install --no-frozen-lockfile
pnpm exec 86k add iac-adr                                 # on an installed project
```

| Blueprint | Creates | Rules |
|---|---|---|
| `devcontainer` | `.devcontainer/` (Node 22 + pnpm, PostgreSQL 16 via compose), `.env.example` | INF-1 |
| `ci-contract-db` | `.github/workflows/contract-and-db.yml`: codegen without diff, migrations applied twice on an empty Postgres | API-2, DB-4 |
| `iac-adr` | `docs/adr/0001-production-platform.md` (decision checklist), `infra/README.md` | INF-2..INF-9 |
| `ts-fullstack-skeleton` | TypeScript workspace showing notes CRUD, tenant scoping via `tenantId`, and one shared title rule in `packages/notes-domain`. Includes unit tests. | ARC, API, DB, TST |

Blueprint files belong to the project. Apply them with `init` or `add`. On
`add`, `--force` applies only to the requested blueprints. Existing files are
kept during normal installation. Choose an IaC tool and provider in the ADR.

When `ts-fullstack-skeleton` finds a root `package.json`, it merges in missing
scripts and settings. If both manifests set the same key to different values,
the installer reports the conflict and keeps the project's value, including
with `--force`. This also preserves a framework dependency pinned to a commit SHA.

After `init`, or after an `add` that changes the workspace manifests, regenerate
`pnpm-lock.yaml` with `pnpm install --no-frozen-lockfile` at the project root.
Review and commit the blueprint changes and the lockfile before running
`pnpm install --frozen-lockfile` in CI.

To remove the Notes example, use the paths under `removable.notes` in the
`ts-fullstack-skeleton` manifest. Remove the sample files or replace them with
your own feature and update the links in the project README. If you also delete
`packages/notes-domain`, remove its references
from the API and web manifests and update the lockfile. Keep any already applied
migration (DB-1). A checkout with no migration files has nothing to apply.
`86k status` accepts missing files marked as removable and `86k sync` leaves
blueprint files alone.

## Gates reference
| Command | Blocks when |
|---|---|
| `86k-check adapters` | managed framework files are missing, edited locally or from another version |
| `86k-check ci-policy` | workflows use tags instead of SHAs, extra permissions, privileged events, forwarded secrets, `continue-on-error`, or miss a required command |
| `86k-check dependencies` | a dependency was added without an approval entry (`--verify-registry` also checks it exists on npm) |
| `86k-check docs` | source changed without docs and without `Docs-Impact: none - <reason>` |
| `86k-check rule-ids` | code or documentation cites a framework rule ID that is missing from the core standards |
| `86k-check secrets` | added lines look like credentials, or key/env files are committed (`--all` scans the whole repo) |
| `eslint` | complexity, size, naming, layer boundaries, missing JSDoc, unsafe constructs |
