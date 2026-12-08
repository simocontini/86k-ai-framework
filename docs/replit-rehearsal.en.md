# Rehearse the Keel feature workflow on Replit

Use a disposable GitHub repository with an empty baseline commit. Import it from GitHub into Replit. In Shell, check `node --version` and `pnpm --version` against the [installation guide](getting-started.en.md). Use a published framework tag or an accessible, pinned commit. The framework repository is public, so no access setup is needed.

## Before the feature

- [ ] Install the framework dependency and run `pnpm exec keel init --tools replit`. Check that `replit.md` directs Agent to the root `AGENTS.md`. **Expected:** the profile folder READMEs and tools exist, and there is no Notes feature or API contract.
- [ ] Run `pnpm exec keel status`. Open the Agent with a request to read `AGENTS.md` and build tenant-scoped Notes. Check the [recommended skills](methodology/recommended-skills.en.md). **Expected:** any missing skill appears as a warning, and Agent proposes commands and waits for permission before installing external skills.
- [ ] Commit the framework setup and create a feature branch. Regenerate the pnpm lockfile after adding approved tooling. Use a disposable PostgreSQL instance and a verified local oasdiff binary for the checks. **Expected:** the baseline contains only the framework and toolchain. [Replit project instructions](https://docs.replit.com/features/project-setup/replit-dot-md)

## Follow the eight steps

1. **Spec.** Write `docs/features/notes.md` with acceptance criteria for CRUD, title validation and tenant isolation. **Expected:** the first feature commit contains the spec before application source.
2. **Contract.** Write `packages/api-spec/openapi.yaml` with versioned operations, session requirements, bounded pagination and Problem Details. **Expected:** the contract has valid success and error examples while the route files are still absent.
3. **Generate.** Run `pnpm exec keel codegen` and repeat with `--check`. **Expected:** the client, types and executable validators are created under `packages/contracts/src/generated`. Freshness passes.
4. **Failing tests.** Write the domain, service, HTTP, UI and migration tests. Run a test for rejecting a blank title and observe it fail for the missing behaviour. **Expected:** at least one assertion fails before the real implementation. HTTP cases include no session, insufficient role and access to another tenant.
5. **Implement.** Add only the Notes files in their documented folders. The hook uses the generated client through `shared/api`. **Expected:** the same test now passes and the router test writes an inventory from the registered handlers.
6. **Verify.** Run the commands below. **Expected:** typed lint, TypeScript, tests, production dependency audit and every framework gate pass. The second PostgreSQL migration run applies zero files.
7. **Document.** Update the feature and API documentation, the changelog and any required ADR. **Expected:** both language guides describe the resulting behaviour and the docs gate is green.
8. **Prepare the PR.** Compare against the setup commit, fill the checklist and include test, coverage, contract and migration evidence. Open a PR for human review if authorized for that disposable repo. **Expected:** the feature diff follows the recorded order, and the PR names its remaining work.

```sh
pnpm run typecheck
pnpm run lint
pnpm run test
pnpm audit --prod --audit-level high
pnpm exec keel codegen --check
pnpm run db:migrate
pnpm run db:migrate --expect-no-pending
pnpm exec keel check all --base origin/main
```

Use the setup commit SHA in place of `origin/main` if it is only available locally. The automated comparison is the framework's `Fresh consumer smoke` job. This checklist covers the Replit import and Agent session on an actual Replit account.
