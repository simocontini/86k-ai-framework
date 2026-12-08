# 0005 — Opt-in blueprints and infrastructure chosen per project through an ADR

**Status:** Accepted · **Date:** 2026-12-07 · **Deciders:** @simocontini

## Context
Rules and gates (v0.1–v0.2) tell agents *how* to write code but every new project still starts from an empty
folder: environment, CI for the contract and the migrations, and the production platform are reinvented each time.
A shared IaC blueprint was suggested; our projects run on different platforms (Replit, containers, managed PaaS)
and an imposed provider would be wrong for most of them.

## Decision
1. Ship **blueprints**: folders of files installed once as project-owned (`keel init --blueprints`, `keel add`).
   They are starting points, not managed files: `keel sync` never rewrites them.
2. Four blueprints: `devcontainer`, `ci-contract-db`, `iac-adr`, `ts-fullstack-skeleton`.
3. **No IaC provider is imposed.** `iac-adr` installs an ADR with a decision checklist (provider, region, data
   residency, backups, cost, IaC tool) and the INF rules; the project fills it before its first deploy.
4. The framework's own tests keep the blueprints honest: workflows pass `ci-policy`, the skeleton is clean under
   the preset and its tests run in the framework CI.
5. `keel-guard` asks before infrastructure-changing commands from an agent session (INF-5).

## Consequences
- New projects get a working layout, environment and CI in one command; the reference feature shows every layer.
- Blueprint updates do not propagate to existing projects (owned files): the changelog says what to copy by hand.
- The skeleton has no HTTP framework or generator imposed; teams choose them and record the choice in an ADR.
