# 0004 — Installer with vendored rules, shared skill directories and a Claude guard plugin

**Status:** Accepted, point 3 on skills superseded by [ADR-0010](0010-claude-code-plugin.md) · **Date:** 2026-12-07 · **Deciders:** @simocontini · **Implements:** ADR-0001

## Context
ADR-0001 chose `AGENTS.md` + Agent Skills with thin adapters. To make that real, each tool needs files in
the places it reads (checked 2026-12-07 on vendor docs and search results):

| Tool | Instructions | Skills |
|---|---|---|
| Claude Code | `CLAUDE.md` (imports `@AGENTS.md`) | `.claude/skills/`, plugins |
| Codex | `AGENTS.md` (root and nested) | `.agents/skills/` (cwd up to repo root) |
| Cursor | `AGENTS.md`, `.cursor/rules/*.mdc` | `.agents/skills/`, `.cursor/skills/` |
| GitHub Copilot | `.github/copilot-instructions.md`, `AGENTS.md` | `.github/skills/`, `.claude/skills/`, `.agents/skills/` |
| Replit Agent | `replit.md` (root only) | `.agents/skills/` |

Agents must be able to read the rules they cite, also where `node_modules` is absent (cloud agents,
Replit, adoption before the npm dependency is wired).

## Decision
1. `keel init` / `keel sync` install the framework into a project:
   - **vendored** rules and methodology in `.framework/standards/`, `.framework/methodology/`, `.framework/templates/adr/`;
   - skills in `.agents/skills/` (Codex, Cursor, Copilot, Replit) and `.claude/skills/` (Claude Code), with paths rewritten to `.framework/`;
   - adapters: `CLAUDE.md`, `.claude/settings.json` (merge), `.cursor/rules/keel-framework.mdc`, `.github/copilot-instructions.md` generated from `AGENTS.md`, pointer line at the top of `replit.md`;
   - project-owned templates (AGENTS.md, CI, PR template…) created once, never overwritten without `--force`.
2. `.framework/lock.json` records version, profile, tools and the hash of every managed file. `keel-check adapters`
   (part of `all`) fails on drift, missing files or stale files from an older version.
3. Claude Code gets enforcement during the session through the **keel-guard** plugin (marketplace `keel` in this
   repository): PreToolUse hooks deny rule bypasses, secret/managed-file writes and skipped tests, ask before new
   dependencies and gate-config edits; a PostToolUse hook lints every edited file with the project ESLint and feeds
   errors back (exit 2). Skills are **not** shipped in the plugin, to avoid duplicates with `.claude/skills/`.
4. Tools without hooks rely on the same rules through CI gates.

## Consequences
- Positive: every tool reads the same rules offline; upgrades are a reviewable `keel sync` diff; drift is caught in CI.
- Negative: vendored copies add ~40 files to each project; Copilot may list a skill twice when both `.agents/skills`
  and `.claude/skills` exist.
- Verification: installer and plugin tests in `test/`; `claude plugin validate` passes for marketplace and plugin.

## Rules affected
DOC-5, DOC-9, SEC-A1…A8, TST-7, DEP-1.
