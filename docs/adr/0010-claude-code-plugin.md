# 0010 — Claude Code plugin `keel`: guided commands and the skills in one plugin

**Status:** Accepted · **Date:** 2026-12-09 · **Deciders:** @simocontini · **Updates:** ADR-0004 (point 3)

## Context
Keel worked well for people who already knew the workflow: install the package, run `keel init`, ask the agent to
follow `AGENTS.md`. People new to software development did not know where to start or which skill fits which moment.
Claude Code plugins (checked 2026-12-09 on code.claude.com/docs: plugin manifest, marketplace and components
references, skills) can carry skills, hooks and MCP servers, install from the marketplace this repository already
publishes, and declare a dependency on another plugin of the same marketplace. A plugin skill runs as
`/<plugin>:<name>`, and also as the bare `/<name>` when its frontmatter sets `name` and no other command uses it;
`disable-model-invocation: true` makes it run only when the user types it. A plugin skill and a project skill with
the same name both load, so shipping the skills in a plugin while `keel init` also copies them to `.claude/skills/`
would show each skill twice.

## Decision
1. The marketplace `keel` gets a second plugin, `keel`, in `plugins/keel/`. It depends on `keel-guard`, which stays
   unchanged for existing users and installs with it.
2. The plugin carries five command skills that only the user starts: `/keel-new` (check Node.js, pnpm and Git, then
   `keel new` and `bootstrap-mvp`, or `adopt-keel` for existing code), `/keel-feature`, `/keel-fix`, `/keel-done` and
   `/keel-help`. They are thin: they explain each step in plain words and call the framework skills, which keep every
   rule.
3. The plugin carries a copy of every framework skill, with paths rewritten to `.framework/` as the installer does.
   `skills/` stays the only source: `pnpm run sync:plugin-skills` regenerates the copy and a test fails when it is
   stale. The plugin is a separate folder, not the repository root, so the plugin cache stays small and the root
   `bin/` is not put on the `PATH` (a top-level `bin/` also stops installation on claude.ai and Cowork).
4. For Claude Code the skills come only from the plugin: `keel init` and `keel sync` no longer write `.claude/skills/`,
   and `keel sync` removes the copies an earlier version installed while they still match the lock; an edited copy is
   kept and reported. `.agents/skills/` stays for Codex, Cursor, Copilot and Replit. `.claude/settings.json` enables
   both `keel@keel` and `keel-guard@keel`.
5. A `SessionStart` hook reads only the project folder and adds one line of context: an empty folder or a starter
   that is not bootstrapped gets `/keel-new`; a Keel project gets the list of commands; any other folder gets nothing.
   Full checks stay in `/keel-done` (`keel-check all`): a `Stop` hook running them would slow every turn.
6. Later additions go into the same plugin: an MCP server through `.mcp.json` (tools named
   `mcp__plugin_keel_<server>__<tool>`), reusing the installer and checks modules. Replit does not use Claude Code
   plugins and keeps reading `.agents/skills/` and `replit.md`, so a Replit template can offer the same flows through
   the portable skills.

## Consequences
- Positive: one install and one command to start; one copy of each skill in Claude Code; the commands work in every
  folder, before a project exists; Copilot no longer lists Keel skills twice.
- Negative: a Claude Code user without the plugin has no Keel skills in a project installed with `--tools claude`
  only (the project settings offer the plugin on trust); the plugin repeats the skill files, kept in line by a test;
  the marketplace follows the default branch, so a project can run plugin skills newer than its vendored rules until
  it runs `keel sync`.
- Verification: `test/keel-plugin.test.mjs` (manifest, commands, skill copy, session hint), `test/installer.test.mjs`
  (no `.claude/skills/`, removal on sync), `claude plugin validate .` and `claude plugin validate plugins/keel`.

## Rules affected
DOC-5, DOC-9, DOC-12.
