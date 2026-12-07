# DEP — Dependencies

| ID | Rule | Enforcement |
|---|---|---|
| DEP-1 | A new dependency (any section of any `package.json`) MUST be recorded in `.framework/approved-dependencies.json` with `name`, `reason`, `approvedBy` and `date`. The approvals file is owned by tech leads in `CODEOWNERS`, so approval is a human review. | `86k-check dependencies` + CODEOWNERS |
| DEP-2 | Before proposing a package, verify it exists on the registry, is maintained (recent release, issues answered), has an acceptable licence and a reasonable download count. Agents MUST NOT invent package names. | `86k-check dependencies --verify-registry` + review |
| DEP-3 | Prefer the standard library and existing dependencies. A dependency for < 50 lines of trivial code is rejected. | review |
| DEP-4 | Versions use caret ranges in libraries and are locked through the committed lockfile; installs use `--frozen-lockfile`. | ci-policy |
| DEP-5 | Major upgrades are separate PRs with the changelog read and the full suite green. | review |
| DEP-6 | Dependencies from git URLs, tarballs or local paths need an ADR. | review |

### Approval entry

```json
{
  "dependencies": [
    { "name": "zod", "reason": "Runtime validation generated from the OpenAPI contract", "approvedBy": "@tech-lead", "date": "2026-12-07" }
  ]
}
```

First adoption on an existing project: `86k-check dependencies --init` writes every
current dependency as `baseline`, then the rule applies to additions only.
