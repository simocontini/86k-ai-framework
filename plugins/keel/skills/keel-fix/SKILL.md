---
name: keel-fix
description: Fix a bug, an error message or a failing check in a Keel project by finding the root cause first and closing the fix with a regression test, explained in plain words. Use when the user runs /keel-fix.
argument-hint: "[what is wrong, or paste the error]"
disable-model-invocation: true
---

# /keel-fix: fix a problem

The user may be new to software development. Reply in the user's language and explain what you find in plain words before you change anything. The problem as the user described it: $ARGUMENTS

1. If the description above is empty, ask what happened, what they expected, and to paste any error message.
2. If you are on the target branch (`baseRef` in `.framework/config.json`, default `main`), create a branch `fix/<short-name>` from it; uncommitted changes move with the new branch.
3. Follow the `debug-systematically` skill: reproduce the problem, find its root cause and tell the user the cause in one or two sentences before proposing the fix. When the cause is behaviour the spec never described, ask the user what it should be and record it in the spec.
4. Follow the `tdd` skill for the fix: first a regression test that fails because of the bug, then the smallest change that makes it pass. Commit both.
5. Tell the user what was wrong and what changed, then suggest `/keel-done` to run every check and open the pull request.
