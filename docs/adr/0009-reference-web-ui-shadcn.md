# 0009 — Reference web UI: Vite, shadcn/ui and the 86k design tokens

**Status** Proposed · **Date** 2026-12-08 · **Updates** ADR-0005, ADR-0007

## Context

Every MVP should start from the same interface stack so that developers and agents reuse components instead of rewriting them. The profile stays product-free (ADR-0007), so the web stack ships as an opt-in blueprint that `86k bootstrap` selects. The default design system (86k Admin UI) is a set of CSS tokens and component specifications without a React bundle.

## Decision

- Blueprint `web-vite-shadcn` installs `apps/web`: React 19, Vite, React Router, Tailwind v4 and shadcn/ui primitives (`new-york` style, Radix) with exact versions.
- The primitives are vendored from shadcn/ui at release `shadcn@4.24.1` (commit `a3ba5d4`) into `shared/ui/primitives`, with imports rewritten to relative paths. The bootstrap therefore needs only the npm registry, not the shadcn registry service. `components.json` is installed so a project can run `pnpm dlx shadcn@4.24.1 add <component>` later.
- The 86k tokens are the single source of values. `theme.css` maps shadcn roles and every colour token to Tailwind utilities. shadcn's `accent` stays the hover surface; the brand tint is `brand`. `brand.css` holds the accent overrides that `86k bootstrap` derives from `design.accent`.
- UI-1: only `shared/ui` may import primitives and headless libraries. ESLint enforces it.
- The blueprint's exact dependency declarations count as reviewed with the framework release. `86k bootstrap` records them in the project's approvals file, which CODEOWNERS review in the bootstrap PR.
- NAM-3 no longer flags destructured booleans, so component props keep DOM and React names (`disabled`, `open`, `asChild`).

## Consequences

- Positive: one command produces a web app that passes typecheck, lint, tests and build, themed by the product accent.
- Negative: the vendored primitives drift from upstream until a framework release refreshes them. Projects own their copies after installation.
- Follow-up: the 86k Admin UI components (built on these primitives) and their registry, then lint rules on tokens and raw elements (UI-2 and later).

See [UI standard](../../standards/core/14-ui.md) and the [getting started guide](../getting-started.en.md).
