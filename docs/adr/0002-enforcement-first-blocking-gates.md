# 0002 — Enforcement first: every MUST has a gate, gates block

**Status:** Accepted · **Date:** 2026-12-07 · **Deciders:** @simocontini

## Context
Agent vendors state that custom instructions guide the agent but are not guaranteed
(e.g. Replit: "strict requirements aren't guaranteed"). Laboria showed the opposite
pattern working: cognitive complexity ≤ 15 holds because CI fails above it.

## Options
1. Rules as guidance, warnings in lint — low friction, rules erode.
2. **Every MUST maps to a blocking gate (lint, check, CI policy, test) or, when not automatable, to an explicit review item.**

## Decision
Option 2. All preset rules are `error`. `86k-check` exits non-zero on any finding.
Exceptions are configured per path in versioned config with an ADR, never with inline disables
(`reportUnusedDisableDirectives: error`, SEC-A3 for agents).

## Consequences
- Positive: rules hold regardless of which human or agent writes the code.
- Negative: adoption on legacy code needs a plan (baseline approvals, path exceptions with expiry, refactoring like Laboria's CPX plan).
- Verification: the framework lints and checks itself in CI with the same gates.

## Rules affected
All `standards/` MUST rules; CPX, DEP-1, DOC-1, SEC-3, SEC-5 in particular.
