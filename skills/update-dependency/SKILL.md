---
name: update-dependency
description: Update dependencies safely, one package at a time, with its changelog read, the approval entry updated and the full checks run between updates. Use when asked to upgrade, bump or patch a package, when an audit reports a vulnerable version, or when keel-check dependencies fails after a version change.
---

# Update a dependency

Rules: `standards/core/08-dependencies.md` (DEP-1…DEP-6), `07-security.md`.

One package (or one set that must move together, like `react` and `react-dom`) per commit; a major version is its own PR (DEP-5). Never add a new package here: that needs the user's approval first (SEC-A2, DEP-2).

## 1. Inventory
1. `pnpm outdated -r` and `pnpm audit` (read-only). List each candidate with current → target version, kind (patch, minor, major) and reason (security, bug, feature).
2. Order: security fixes first, then patches, then minors, majors last and separately. Skip what has no reason to move.
3. Show the list to the user before a major upgrade or anything touching auth, crypto, the database driver or the build.

## 2. Before each update
Run `verify-done` on the current branch so you know the baseline is green. Read the package's changelog or release notes from the current version to the target: breaking changes, deprecations, new peer dependencies, licence changes.

## 3. Update one
1. `pnpm up -r <package>@<target>` (exact target, no `latest`). Check `pnpm-lock.yaml` changed only where expected.
2. Update the approval entry in `.framework/approved-dependencies.json` (`spec`, `reason`, `approvedBy`, `date`) (DEP-1).
3. Run typecheck, lint, tests, build and `pnpm exec keel-check dependencies --base origin/main --verify-registry`.
4. A failure → `debug-systematically`. Adapt the code to the new API with tests (`tdd`), or revert this one package and report why. Never pin around a failing test or disable a rule to get green.
5. Commit: `chore(deps): update <package> <from> → <to>` with the reason and the changelog notes that mattered.

## 4. Next
Repeat for the next package. At the end run the full `verify-done`, `update-docs` (CHANGELOG "Security" or "Changed" when users or operators notice it) and open the PR with the list of updates, the reasons and the evidence. Framework updates (`@keel/ai-framework`) also run `pnpm exec keel sync` and follow the framework's migration notes.
