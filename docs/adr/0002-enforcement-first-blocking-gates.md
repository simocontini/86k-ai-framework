# 0002 — Enforcement first: every MUST has a gate, gates block

**Status:** Accepted · **Date:** 2026-12-07 · **Deciders:** @simocontini

## Context
Agent vendors describe custom instructions as guidance. A linter in required CI
can enforce a measurable limit such as cognitive complexity ≤ 15.

## Options
1. Rules as guidance, warnings in lint — low friction, rules erode.
2. **Every MUST maps to a blocking gate (lint, check, CI policy, test) or, when not automatable, to an explicit review item.**

## Decision
Option 2. All preset rules are `error`. `keel-check` exits non-zero on any finding.
Exceptions are configured per path in versioned config with an ADR, never with inline disables
(`reportUnusedDisableDirectives: error`, SEC-A3 for agents).

## Consequences
- Positive: rules hold regardless of which human or agent writes the code.
- Negative: adoption on existing code needs a plan for dependency baselines, path-specific exceptions with expiry dates, and refactoring.
- Verification: the framework lints and checks itself in CI with the same gates.

## Rules affected
All `standards/` MUST rules; CPX, DEP-1, DOC-1, SEC-3, SEC-5 in particular.
