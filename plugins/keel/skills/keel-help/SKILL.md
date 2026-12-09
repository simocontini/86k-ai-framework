---
name: keel-help
description: Explain in plain words where the current Keel project is (not set up, feature in progress, checks failing, ready) and which Keel command to run next. Use when the user runs /keel-help.
disable-model-invocation: true
---

# /keel-help: where am I and what next

Reply in the user's language, in a few short sentences, without jargon. Read only; change nothing.

1. Look at the folder. If it holds no project, or a Keel starter whose `.framework/project.json` has no completed bootstrap, say so and suggest `/keel-new`. Stop.
2. If the folder has code but no `.framework/lock.json`, Keel is not installed: suggest `/keel-new`, which offers to adopt it. Stop.
3. Run `pnpm exec keel status`, `git status` and `git branch --show-current`. If you are on a feature or fix branch, read its spec in `docs/features/` and say which acceptance criteria already have passing tests (`git log --oneline <base>..HEAD`, with `baseRef` from `.framework/config.json`, helps).
4. Say what comes next with one command:
   - nothing in progress: `/keel-feature` followed by the idea;
   - a feature or fix in progress with criteria left: continue it, or `/keel-fix` if something is broken;
   - all criteria covered: `/keel-done`;
   - a pull request already open: a person reviews and merges it on GitHub, then `/keel-feature` for the next one.
5. End with the list of Keel commands, one line each: `/keel-new`, `/keel-feature`, `/keel-fix`, `/keel-done`, `/keel-help`.
