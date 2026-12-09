# Development workflow

The same state machine is followed by humans and AI agents. Each state ends with
**an artifact that can be checked**: a state without its artifact is not done.

Start with the eight-step feature procedure in the project’s root `AGENTS.md`. Write acceptance criteria, define the OpenAPI contract and generate its artifacts before writing failing tests. This guide expands that procedure for triage and review.

## 1. Classify the task

| Class | Examples | Mandatory states |
|---|---|---|
| **S — small** | typo, copy change, config value, dependency patch bump, pure rename inside one module | 0, 4, 5, 7 (+ 6 if user-visible; + 2 when it touches feature code without a valid spec) |
| **M — feature / fix** | new screen, new endpoint, bug fix, behaviour change | all states 0–9 (2 only if the contract or a spec changes) |
| **L — structural** | new module or service, schema change, new dependency, security/auth change, new infrastructure, deviation from a MUST | all states + ADR in state 2 + design review before state 4 |

When in doubt, pick the higher class. The class is written in the PR template.

## 2. States

```
0 Intake → 1 Analyze → 2 Specify → 3 Test first → 4 Implement → 5 Verify
   → 6 Document → 7 Human review → 8 Release → 9 Learn
                 ↑__________ failed verification or review ________|
```

| # | State | What happens | Exit artifact (checked by) |
|---|---|---|---|
| 0 | Intake | Restate the request, pick the class, list open questions. Agents ask before assuming on anything irreversible. | Issue/task with class and acceptance criteria (review) |
| 1 | Analyze | Read the relevant code, docs and ADRs; locate the layers involved; find existing tests and similar features to copy. | Short plan in the PR description: files to touch, layers, risks (review) |
| 2 | Specify | Draft the feature spec, then update OpenAPI and regenerate its artifacts. Include a migration plan and an ADR where applicable. | Diff on `openapi.yaml` / `docs/features/*` / `docs/adr/*` (review, CI contract checks) |
| 3 | Test first | Write tests that express the acceptance criteria and fail now. Bugs: a test that reproduces the bug. Refactoring: characterization tests. | Failing tests committed before the implementation (review of commit order) |
| 4 | Implement | Smallest change that makes the tests pass, respecting layers, naming, complexity and comments. | Code (eslint, typecheck) |
| 5 | Verify | Run everything locally, then in CI: typecheck, lint, tests, contract freshness, `keel-check all`. Never bypass a gate (SEC-A3). | Green CI run (ci-policy) |
| 6 | Document | Feature doc, CHANGELOG, README/commands, glossary, ADR status; or an explicit `Docs-Impact: none - <reason>`. | Docs diff (`keel-check docs`) |
| 7 | Human review | A human reviews the PR against the template checklist. Agents never approve or merge their own PR. | Approved PR (branch protection) |
| 8 | Release | Merge, deploy through the pipeline, run migrations through the runner, watch errors. Production actions need human confirmation. | Release note / deploy log (review) |
| 9 | Learn | Anything surprising becomes a rule, a test, a lint, a skill update or a `docs/lessons/` entry. | Follow-up PR or issue (review) |

## 3. Definition of Done (class M)

- [ ] Acceptance criteria from state 0 are covered by tests that passed in CI.
- [ ] Contract changed first; generated code regenerated; compatibility checked.
- [ ] No ESLint error, no new `eslint-disable`, complexity ≤ 15 everywhere.
- [ ] New exported functions documented (CMT-1); names follow NAM.
- [ ] Authorization tested for the unauthorized and other-tenant cases.
- [ ] No new dependency without approval (DEP-1); no secret (SEC-3).
- [ ] Docs and CHANGELOG updated (DOC-1/2).
- [ ] Human review approved.

## 4. How agents use this workflow

- The skills in `skills/` implement states 1–6 for the common tasks
  (`write-spec`, `plan-work`, `new-feature`, `new-endpoint`, `new-migration`,
  `tdd`, `debug-systematically`, `verify-done`, `review-change`,
  `refactor-complexity`, `update-dependency`, `update-docs`, `security-review`,
  `write-adr`, `adopt-keel`, `bootstrap-mvp`).
- An agent reports the current state at each step ("State 3 — tests written,
  4 failing as expected") so the human can stop it early.
- States 0–2 use `write-spec` when the task creates or changes a feature spec:
  class M work that changes the contract or a spec, class L work on a feature,
  and a class S change to feature code whose spec is missing or has no
  acceptance criteria. A dependency, infrastructure or other class L change
  with no feature behind it needs no spec and says why in the PR. Whatever the
  class, `keel-check specs` rejects a changed spec with no acceptance criteria,
  and a spec committed after the first change to its feature's code in the
  branch unless it already had acceptance criteria at the merge base: write a
  new spec before or with that code, never after, while a spec that was
  already valid at the merge base came first and can be edited later. For longer
  features, states 0–2 also use `plan-work`
  for the plan in the spec's Plan section. State 5 uses `verify-done`, which
  maps every acceptance criterion to fresh evidence, and `review-change`
  reviews the diff before the PR.
- State 3 follows the `tdd` skill: each acceptance criterion in the spec in
  `docs/features/` becomes at least one test that is watched failing. The spec
  stays the only source: no separate plan or test list.
- When a gate fails or a bug appears, the agent finds the cause with the
  `debug-systematically` skill and closes every bug with a regression test, or
  stops and reports. It does not weaken the gate.
