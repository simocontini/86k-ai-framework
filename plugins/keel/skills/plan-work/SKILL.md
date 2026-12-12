---
name: plan-work
description: Break the feature spec into small, ordered, checkable steps linked to its acceptance criteria, written in the Plan section of docs/features/<feature>.md. Use after write-spec when a feature needs more than a few commits or touches several layers, and to resume a feature in progress.
---

# Plan the work

Rules: `.framework/methodology/workflow.en.md`, the profile's directory map. Adapted from the Superpowers writing-plans skill (MIT, see `NOTICE.md`).

The plan lives in the `## Plan` section of `docs/features/<feature>.md`. It is derived from the spec: never write it in a separate file, issue or chat-only list. When the criteria change, update the plan in the same commit.

## 1. Check the input
The spec exists and has numbered acceptance criteria the user agreed to. If not, run `write-spec` first. If the spec covers independent parts (for example a back-office and a public page), propose splitting it into separate features, each with its own spec.

## 2. Map the files
Before the steps, list the files to create or change per layer, following the profile: contract (`packages/api-spec`), migrations, `domain/`, `services/`, `repositories/`, `routes/`, `features/<feature>/` (domain, hooks, components, page). Reuse the closest existing feature as the template. Note risks: schema change, auth change, new dependency (class L → `write-adr` first).

## 3. Write the steps
- Order: contract and codegen → migration → domain → service and repository → route → UI → docs.
- One step is the smallest change that carries its own test cycle and could be reviewed alone. Fold setup and docs into the step that needs them.
- Each step names the criteria it covers and the tests that prove it: `- [ ] 3. Reject an empty title in the domain (criterion 2) — domain/note.test.ts "rejects an empty title"`.
- Every criterion appears in at least one step. Add a last step for edge cases the spec implies but no step tests (empty list, invalid input, other tenant).
- Write names, signatures and values the steps depend on; leave the obvious to the implementer.

## 4. Work the plan
Before the first step, when a step adds or changes an endpoint, check that the plan puts every applicable test of `new-endpoint` step 4 (success, validation error, unauthenticated, wrong role, other tenant's resource, not found, conflict) in that endpoint's own step, not in an earlier one whose checks it would keep red, and correct the plan if not. Follow the steps in order with `tdd`. For each step, commit its tests first (`test(<feature>): …`), watching those for added or changed behaviour fail; a test for behaviour the step keeps may already pass; then implement, run the step-level check of `verify-done` (working-tree checks and that step's criteria), and commit the code with the tick (`- [x]`). Review, docs and the PR come once, after the last step. A step that turns out wrong is rewritten in the plan before the code changes. When resuming, read the spec and the plan and continue from the first unticked step; if `git log` already holds that step's failing-test commit, run its tests to confirm those for added or changed behaviour still fail and go on to the implementation.

## Red flags
A plan in another file; steps with no criterion; a criterion with no step; steps like "implement the backend"; changing course without updating the plan.
