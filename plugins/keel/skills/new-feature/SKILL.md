---
name: new-feature
description: Build a new user-facing feature end to end following the Keel workflow (analyze, contract first, tests first, layered implementation, docs). Use when asked to add a screen, a flow or a capability that spans frontend and/or backend.
---

# New feature

Follow `.framework/methodology/workflow.en.md`. Report the current state number at each step.

## 0. Intake
1. Restate the request in 2–3 lines and list acceptance criteria as testable sentences. If the request leaves out who it is for, what success looks like or the rules, run `write-spec` first.
2. Classify the task (S/M/L). New dependency, schema change or auth change → class L: stop and propose an ADR (`write-adr`) before coding.
3. Ask the user about anything ambiguous that would be expensive to undo.

## 1. Analyze
1. Read `AGENTS.md`, the profile (`.framework/standards/profiles/<profile>/README.md`) and the docs of the closest existing feature.
2. Find the most similar feature in the codebase and use it as the template (structure, naming, tests).
3. Note the files to create/change per layer, contract changes, migrations and risks. They go into the plan in state 2.

## 2. Specify
1. Write the spec with `write-spec`. If `docs/features/<feature>.md` (the folder name under `features/`) already exists, keep its agreed criteria and plan and update it; otherwise copy `docs/features/_template.md` there. Fill purpose, roles, acceptance criteria, rules, edge cases, API operations and UI pattern. A new spec, or one that had no acceptance criteria at the merge base, is committed before or with the first code change: `keel-check specs` fails otherwise (DOC-3). A spec that already had acceptance criteria at the merge base can also be edited after the code.
2. Backend involved → run the `new-endpoint` skill steps 2–3 (contract first, regenerate).
3. More than a few steps → run `plan-work`: the plan goes in the spec's `## Plan` section, never in a separate file. A schema change is then one of its steps, done with `new-migration` inside the `plan-work` section 4 cycle.
4. Schema involved and no plan → run `new-migration` now.

## 3. Test first
When `plan-work` ran in step 2.3, its section 4 already wrote the tests and the code step by step: skip steps 3 and 4 and go to step 5. A plan that adds or changes an endpoint must put every applicable test of `new-endpoint` step 4 in that endpoint's own step, committed with its tests before its implementation, those for added or changed behaviour failing (success, validation error, unauthenticated, wrong role, other tenant's resource, not found, conflict); `plan-work` section 4 checks this before it starts, and you confirm it before skipping.

Follow the `tdd` skill: each acceptance criterion in the spec becomes at least one test; watch it fail when the criterion adds or changes behaviour. With a plan, write and commit the tests one step at a time as `plan-work` section 4 says, not all at once, so every step can end green.
1. Domain rules → unit tests in `features/<feature>/domain/<feature>.test.ts` (frontend) or `domain/*.test.ts` (backend).
2. Endpoints → integration tests: success, validation error, unauthenticated, unauthorized/other tenant, not found, conflict.
3. Run them and confirm that the tests for added or changed behaviour fail for the expected reason; a test for behaviour the change keeps may already pass. Commit: `test(<feature>): ...`.

## 4. Implement (frontend layout)
Make one failing test pass at a time with the smallest change, then refactor while green (`tdd` steps 4–6).
```
features/<feature>/
  domain/<feature>.ts          pure rules (no React/API/browser)
  hooks/use<Feature>Page.ts    data via generated hooks, URL state, derived values, actions
  components/*.tsx             props in, markup out
  <Feature>Page.tsx            compose only (~80 lines)
```
Backend: `routes/` thin → `services/` use case → `domain/` rules → `repositories/` data.
Respect: complexity ≤ 15, JSDoc on exported functions, verb-first names, boolean prefixes, semantic design tokens only.
UI: compose the components of `shared/ui` (and `docs/design-system` when present); no raw controls, literal or palette colours, or arbitrary Tailwind values in features (UI-3). A missing component goes to `shared/ui` first, with its test. Duplicate functions are extracted and reused (CPX-8).

## 5. Review and document
Run the `review-change` skill on the diff and fix its findings, then the `update-docs` skill. Commit the results.

## 6. Verify and open the PR
Run the `verify-done` skill on the final commit: its working-tree checks (typecheck and build when declared, lint, tests) and `keel-check all` with the base it resolves, fresh, with every acceptance criterion mapped to a passing test. Fix causes with the `debug-systematically` skill; never disable a rule or skip a test. Any fix, code or documentation, goes back through step 5 (review and docs) and is committed before you run `verify-done` again. If blocked, stop and report. Then open the PR with the template filled (class, states, evidence).
