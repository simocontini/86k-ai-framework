# Getting started

## 0. Start a new product from the starter

For a new product (MVP), do not install the framework by hand and do not build
in this repository. On GitHub open the private `86k-mvp-starter` repository,
choose **Use this template**, name the new repository after the product, and
open it in your coding agent (Claude Code, Codex, Cursor or Replit Agent).

The starter already contains the framework installation. On first open the
agent reads `AGENTS.md`, finds no `.framework/project.json` and runs the
`bootstrap-mvp` skill. The skill asks:

1. the product name, a one-sentence summary and the first feature's acceptance criteria;
2. whether you have a design system. Without one it uses the 86k Admin UI default
   and asks for the brand colour, the logo, whether the product has an AI
   assistant, and the interface language.

It then runs the deterministic command. The command renames the project, installs
the `web-vite-shadcn` web app (React, Vite, Tailwind v4, shadcn/ui primitives on
the 86k tokens), adds the 86k Admin UI components and their reference docs when
that design system is chosen, applies the brand colour and the interface language,
pre-approves the blueprint's exact dependencies and records the answers (DOC-12):

```sh
pnpm exec 86k bootstrap --name "Acme console" --summary "Back office for Acme operators" \
  --design 86k-admin-ui --accent "#2557D6" --assistant no --locale it-tu
```

| Option | Values | Default |
|---|---|---|
| `--design` | `86k-admin-ui`, `custom` (needs `--source <path>`) | `86k-admin-ui` |
| `--accent` | hex colour | `#2557D6` |
| `--logo` | path of an SVG inside the project | none |
| `--assistant` | `yes`, `no` | `no` |
| `--locale` | `it-tu`, `it-lei`, `en` | `it-tu` |
| `--tools`, `--dry-run`, `--force` | as for `86k init`; `--force` replaces an existing project file | |

`86k status` warns while the project file is missing, and `86k-check project`
fails when the file does not follow the schema or points to missing files. In the starter, `project.required` is
true in `.framework/config.json`, so the check also fails while the file is missing.
The sections below cover adopting the framework in an existing project.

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

In the trusted Ubuntu job, add these steps after checkout and pnpm setup.
They use a temporary private key file, check the pinned host key, and keep
the required install command in its own step.

```yaml
- name: Prepare read-only framework access
  id: framework_ssh
  shell: bash
  env:
    FRAMEWORK_DEPLOY_KEY: ${{ secrets.FRAMEWORK_DEPLOY_KEY }}
  run: |
    set +x
    : "${FRAMEWORK_DEPLOY_KEY:?Configure the FRAMEWORK_DEPLOY_KEY Actions secret}"
    key=$(mktemp "$RUNNER_TEMP/86k-deploy-key.XXXXXX")
    trap 'rm -f -- "$key"' ERR
    chmod 600 "$key"
    printf '%s\n' "$FRAMEWORK_DEPLOY_KEY" > "$key"
    ssh_command="ssh -F /dev/null -i \"$key\" \
      -o BatchMode=yes -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes \
      -o UserKnownHostsFile=\"$PWD/.github/ssh/github-known-hosts\" -o GlobalKnownHostsFile=/dev/null"
    printf 'command=%s\nkey=%s\n' "$ssh_command" "$key" >> "$GITHUB_OUTPUT"
- name: Install
  env:
    GIT_SSH_COMMAND: ${{ steps.framework_ssh.outputs.command }}
  run: pnpm install --frozen-lockfile
- name: Remove temporary deploy key
  if: ${{ always() }}
  shell: bash
  env:
    FRAMEWORK_TEMP_KEY: ${{ steps.framework_ssh.outputs.key }}
  run: |
    if [[ "$FRAMEWORK_TEMP_KEY" == "$RUNNER_TEMP"/86k-deploy-key.* ]]; then
      rm -f -- "$FRAMEWORK_TEMP_KEY"
    fi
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
| `AGENTS.md`, `CHANGELOG.md`, `docs/glossary.md`, `.github/pull_request_template.md` | owned: created once, then yours |
| `eslint.config.mjs`, `.framework/config.json`, `approved-dependencies.json`, `action-pins.json`, `.github/workflows/ci.yml`, `.github/CODEOWNERS` | owned, only with gates |
| `.framework/standards/`, `.framework/methodology/`, `.framework/templates/adr/` | managed: vendored rules |
| `.agents/skills/*` (Codex, Cursor, Copilot, Replit), `.claude/skills/*` (Claude Code) | managed: skills |
| `CLAUDE.md`, `replit.md`, `.cursor/rules/86k-framework.mdc`, `.github/copilot-instructions.md` | reference-only adapters for selected tools |
| `.claude/settings.json` (keys merged), first line of `replit.md` | adapters |
| `.framework/lock.json` | version, tools and hashes of managed files |

Codex loads the root `AGENTS.md` directly. The other tool adapters direct agents to that file. `86k-check adapters` and `86k status` flag missing pointers and additional adapter instructions. On upgrade, `86k sync` replaces intact generated adapters. If it reports local instructions, move them into `AGENTS.md` and restore the pointer shown by `86k status`.

Fill in the project section in `AGENTS.md` and set your team in `CODEOWNERS`. The [directory map](../standards/profiles/ts-fullstack/structure.md) lists the profile folders created by `86k init` with one-line READMEs. The installer merges the quality scripts into an existing `package.json`, reports conflicts and keeps the existing values. Configure your test, API and migration scripts for the chosen runtime. `86k status` reports missing folders as errors and unexpected layers as warnings.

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
Configure a GitHub branch protection rule or ruleset for `main`. Require pull
requests, at least one approving human review, and code owner review for paths
covered by `CODEOWNERS`. Make the `verify` job in `CI` a required status check.
Require `contract-and-db` when you install that blueprint. For the framework
repository, also require `Fresh consumer smoke`. Review the names shown on a
pull request when selecting the required checks.

## 7. Blueprints (optional starting points)
```
pnpm exec 86k blueprints                                  # list
pnpm exec 86k init --blueprints devcontainer,ci-contract-db
pnpm install --no-frozen-lockfile
pnpm exec 86k add iac-adr                                 # on an installed project
```

| Blueprint | Creates | Rules |
|---|---|---|
| `devcontainer` | `.devcontainer/` (Node 22 + pnpm, PostgreSQL 16 via Compose, and the PostgreSQL client), `.env.example` | INF-1 |
| `ci-contract-db` | `.github/workflows/contract-and-db.yml` validates OpenAPI response examples, checks generated code, applies migrations, and requires zero pending files on the second run | API-2, DB-4 |
| `iac-adr` | `docs/adr/0001-production-platform.md` (decision checklist), `infra/README.md` | INF-2..INF-9 |
| `web-vite-shadcn` | `apps/web`: React, Vite, React Router, Tailwind v4, shadcn/ui primitives in `shared/ui/primitives`, 86k tokens and brand overrides, Vitest with LCOV at the root. Applied by `86k bootstrap`. | UI-1, UI-2, ARC-5, TST-1 |
| `86k-admin-ui` | The default design system: 30 components in `apps/web/src/shared/ui` (AppShell, DataTable, Dialog, Drawer, FormField, Toast and the rest) with tests, and the reference in `docs/design-system`. Applied by `86k bootstrap --design 86k-admin-ui`. | UI-1, UI-2, ARC-5 |

Blueprint files belong to the project. Apply them with `init` or `add`. On
`add`, `--force` applies only to the requested blueprints. Existing files are
kept during normal installation. Choose an IaC tool and provider in the ADR.

After installing, regenerate and commit `pnpm-lock.yaml` before using `--frozen-lockfile`. The old `ts-fullstack-skeleton` blueprint name remains available as a compatibility alias for the default directory layout. The [Notes reference](../examples/notes/README.md) lives in the framework source and is used explicitly by CI. The installer does not copy it. Existing projects keep their copied code, which is treated as their own product code. To create missing layout folders in an existing project, rerun `86k init` with the original tool and gate selections shown by `86k status` and review the diff.

When using `ci-contract-db`, add `pnpm run codegen --check`, `pnpm run db:migrate`,
and `pnpm run db:migrate --expect-no-pending` to `ci.requiredCommands` so policy
validation requires all three. Keep required commands in dedicated CI steps
for pull requests that target the configured base branch.

## 8. Design and verify the API

1. Write the feature spec, then declare its HTTP operations in `packages/api-spec/openapi.yaml`. Follow the [API standard](../standards/core/10-api-contracts.md) for versioned paths, auth, pagination, status codes, idempotency and Problem Details.
2. Run `pnpm exec 86k codegen` before writing implementation or tests. Commit the generated TypeScript declarations, executable validators and fetch client in `packages/contracts/src/generated`. Declare `ajv` and `ajv-formats` as runtime dependencies of the contracts workspace when it imports generated validator helpers, and record their dependency approvals.
3. At integration test time, emit `.framework/routes.json` from the actual registered handlers. The file follows `{ "routes": [{ "method": "GET", "path": "/api/v1/notes/{id}", "operationId": "getNote" }] }`. Use `writeRouteManifest(cwd, routes)` from `@86k/ai-framework/api` or produce the same format in your adapter. Add the file to `.gitignore` and run the test before the framework gate.
4. Instantiate the generated client inside `apps/web/src/shared/api`. Feature hooks call that entry point. The client checks the response status, content type and body, including documented errors.

Run `pnpm exec 86k codegen --check` to check freshness or `pnpm exec 86k check api --base origin/main` to check freshness, validate the contract and examples, compare registered routes and enforce the version bump for breaking changes. The distributed workflow installs the pinned comparison binary with SHA-256 verification. For local API checks, place oasdiff 1.42.0 on PATH or set `FRAMEWORK_OASDIFF` to the verified binary. When upgrading an existing CI workflow, copy the new install step and place `86k-check all` after tests so they can write the inventory. [oasdiff releases](https://github.com/oasdiff/oasdiff/releases/tag/v1.42.0)

The built-in profile uses a single OpenAPI 3.1 file with internal references, JSON bodies, and scalar path, query and header parameters. Record any other media type, schema layout or serialization requirement in an ADR before extending the project profile.

## 9. Verify tests on changed files

Run your project test suite with LCOV output and then run `pnpm exec 86k check tests --base origin/main`. The gate covers committed production changes in services, domain, routes, repositories and features. It requires a changed test with the same file stem, colocated or under a test directory, or one matched by a configured suite mapping. Every qualifying file must meet the configured line coverage across its executable lines.

The default report is `coverage/lcov.info` and the default minimum is 80%. Set `tests.coverageReport`, `tests.minLineCoverage` and any `tests.mappings` in `.framework/config.json`. A mapping is an object such as `{ "source": "apps/api/src/routes/note-*.ts", "tests": ["apps/api/src/routes/notes-http.test.ts"] }`. Generate the coverage and route inventory during CI tests, keep coverage artifacts out of Git and run the framework gates afterwards.

For an exceptional case, put a visible `Tests-Waiver: <specific reason>` line and supporting evidence in the PR body for the human reviewer. The runner reads the GitHub pull request payload. To reproduce it locally, pass `--pr-body <file>`. All other checks still run. See the [testing standard](../standards/core/05-testing.md).

## 10. Review the recommended skill sets

On first opening a project, read the [recommended skills guide](methodology/recommended-skills.en.md). `86k status` warns when it cannot detect a skill set in project files. Check host-level plugins and ask before installing anything. 86k governs the feature workflow.

The [manual Replit rehearsal](replit-rehearsal.en.md) shows the complete feature workflow and its expected results. The [MVP rehearsal](mvp-rehearsal.en.md) checks that any coding agent starts a product from the starter with the same questions, folders and gates.

## Gates reference
| Command | Blocks when |
|---|---|
| `86k check tests` | a changed production file lacks a corresponding test or required line coverage |
| `86k check api` | contract, examples, generated files, route inventory or version compatibility fail |
| `86k-check adapters` | managed framework files are missing, edited locally or from another version |
| `86k-check ci-policy` | workflow security settings are invalid or a required command is missing, conditional, or allowed to fail |
| `86k-check dependencies` | a dependency is added or its declaration changes without the matching approval (`--verify-registry` checks registry-backed packages on npm) |
| `86k-check docs` | source changed without docs and without `Docs-Impact: none - <reason>` |
| `86k-check eslint-disables` | an inline directive disables all rules or a preset rule, or lacks a specific reason for an external rule |
| `86k-check project` | `.framework/project.json` exists but does not follow the schema or points to missing files |
| `86k-check specs` | code under `features/<name>/` changes without `docs/features/<name>.md`, the spec has no "Acceptance criteria" list, or it was committed after the code (`Spec-Impact: none - <reason>` waives it) |
| `86k-check rule-ids` | code or documentation cites a framework rule ID that is missing from the core standards |
| `86k-check secrets` | added lines look like credentials, or key/env files are committed (`--all` scans the whole repo) |
| `eslint` | complexity, size, naming, layer boundaries, missing JSDoc, unsafe constructs |

For a changed dependency declaration, include its exact `name`, `section` and
`spec` in the approval alongside the reason, approver, and date. The CI
workflow also runs `pnpm audit --prod --audit-level high` (SEC-15).
