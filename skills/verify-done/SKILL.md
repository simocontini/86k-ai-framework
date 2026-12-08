---
name: verify-done
description: Run the checks fresh and tie every acceptance criterion to concrete evidence before saying work is done, fixed or passing. Use before any completion claim, commit that closes a step, pull request or hand-over to the user.
---

# Verify before saying done

Rules: `docs/methodology/workflow.en.md` (state 5, Definition of Done), `05-testing.md` (TST-7, TST-10). Adapted from the Superpowers verification-before-completion skill (MIT, see `NOTICE.md`).

```
NO COMPLETION CLAIM WITHOUT FRESH EVIDENCE
```

"Should pass", "looks right" and an earlier run are not evidence. If you did not run the command after your last change, you cannot claim its result.

## 1. Run the gates fresh
From the repository root, after the last change is committed (the Keel checks only see `<base>...HEAD`):

```sh
pnpm run typecheck && pnpm run lint && pnpm run test
pnpm exec keel-check all --base origin/main   # --base main when origin/main does not resolve
pnpm run build                                # when the project has a build
```

Read the whole output: exit code, number of failures, warnings. A failure is reported as it is and goes to `debug-systematically`; never weaken a gate to get green (TST-7, SEC-A3).

## 2. Check the criteria one by one
Open `docs/features/<feature>.md`. For each numbered acceptance criterion write the evidence: the test name that covers it and that it passed in this run, or for UI the screen and the action you checked. A criterion with no evidence is not done. Tick the plan steps that are now proven.

## 3. Check the claims
| Claim | Evidence | Not enough |
|---|---|---|
| Tests pass | test output with 0 failures, this run | an earlier run, one file only |
| Bug fixed | the regression test failed before the fix and passes now | "code changed" |
| Build works | build exit code 0 | lint passing |
| Spec met | every criterion mapped to a passing test | "tests pass" |
| Delegated work done | the diff shows the change and the checks pass | the sub-agent said so |

## 4. Report
State the actual status with the evidence: commands run and their results, criteria → tests, anything failing or not verified, by name. This text goes in the PR "Evidence" section. Then `review-change`, `update-docs` and the PR.

## Red flags
"Done!", "should work now", "probably", committing or opening the PR before running the checks, trusting a partial run, a red test you saw and did not mention.
