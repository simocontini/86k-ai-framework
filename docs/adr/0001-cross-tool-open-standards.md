# 0001 — Build on open cross-tool standards: AGENTS.md and Agent Skills

**Status:** Accepted · **Date:** 2026-12-07 · **Deciders:** @simocontini

## Context
The team uses several AI coding tools (Claude Code, Codex, Replit Agent, Cursor, Copilot).
Each has its own instruction file (`CLAUDE.md`, `replit.md`, `.cursor/rules`, `.github/copilot-instructions.md`).
Maintaining rules per tool leads to drift. As of December 2026:
- `AGENTS.md` is read by Codex, Cursor, Copilot and ~20 other tools and is stewarded by the Agentic AI Foundation (Linux Foundation);
- Claude Code reads `CLAUDE.md`, which can import `AGENTS.md` with `@AGENTS.md`;
- Replit Agent reads `replit.md` and discovers skills in `.agents/skills/`;
- the Agent Skills format (`SKILL.md`) is supported by 70+ platforms.

## Options
1. One file per tool, written by hand — maximum tool fit, guaranteed drift.
2. **`AGENTS.md` as the single constitution + `SKILL.md` procedures + thin per-tool adapters** — one source of truth, small adapters.
3. A proprietary generator producing every tool format — extra tooling to maintain.

## Decision
Option 2. `AGENTS.md` holds principles and commands (≤ 200 lines) and points to `standards/`.
Procedures are Agent Skills. Each tool gets an adapter that only points back (e.g. `CLAUDE.md` = `@AGENTS.md`).

## Consequences
- Positive: one place to change a rule; works with tools that do not exist yet if they adopt the standards.
- Negative: tool-specific features (path-scoped rules, hooks) live in adapters and must be kept in sync.
- Verification: adapters are generated/installed by the framework init script (planned v0.2) and checked in CI.

## Rules affected
DOC-5.
