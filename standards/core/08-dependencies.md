# DEP — Dependencies

| ID | Rule | Enforcement |
|---|---|---|
| DEP-1 | A new or changed dependency declaration MUST have an entry in `.framework/approved-dependencies.json` with `name`, `reason`, `approvedBy` and `date`. For changed specs, moves between sections, and non-registry sources, also record the exact `section` and `spec`. The code owner reviews the approval in the PR. | `keel-check dependencies` + CODEOWNERS |
| DEP-2 | Before proposing a package, verify it exists on its declared registry when applicable, is maintained (recent release, issues answered), has an acceptable licence and a reasonable download count. Agents MUST NOT invent package names. | `keel-check dependencies --verify-registry` + review |
| DEP-3 | Prefer the standard library and existing dependencies. A dependency for < 50 lines of trivial code is rejected. | review |
| DEP-4 | Versions use caret ranges in libraries and are locked through the committed lockfile; installs use `--frozen-lockfile`. | ci-policy |
| DEP-5 | Major upgrades are separate PRs with the changelog read and the full suite green. | review |
| DEP-6 | Dependencies from git URLs, tarballs or local paths need an ADR. | review |

The `update-dependency` skill applies DEP-1, DEP-4 and DEP-5 to upgrades: one package per commit, changelog read, approval entry updated and the full checks run between updates.

### Approval entry

```json
{
  "dependencies": [
    { "name": "zod", "section": "dependencies", "spec": "^4.0.0", "reason": "Runtime validation generated from the OpenAPI contract", "approvedBy": "@tech-lead", "date": "2026-12-08" }
  ]
}
```

On first adoption, stage the package manifests and run
`keel-check dependencies --init` to record their exact declarations as the
baseline. Record later additions and changes in the approval file. An exact
approval can use `registry: false` for a private registry package. Workspace
and explicit Git, URL, or local references are resolved by the package manager.
Use the frozen lockfile and dependency audit for transitive changes.
