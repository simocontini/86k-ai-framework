# 0006 — Reference-only agent adapters

**Status** Accepted · **Date** 2026-12-08 · **Updates** ADR-0004

`AGENTS.md` is the canonical entry point for project instructions. Claude uses an import, Cursor uses an always-applied pointer, Copilot and Replit use links, and Codex loads the root file directly. Integration settings such as the Claude guard configuration remain tool-specific.

The adapter check requires the canonical content and flags added instructions. Sync can upgrade a generated file whose previous hash matches. Existing local instructions are a conflict that the project resolves by moving them into `AGENTS.md`.

See the [English guide](../getting-started.en.md) and the [Italian guide](../getting-started.it.md). DOC-5, DOC-9, DOC-11.
