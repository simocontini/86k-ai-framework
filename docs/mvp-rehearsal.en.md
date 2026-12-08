# Rehearse a new MVP with any coding agent

Use this checklist to verify that a coding agent (Claude Code, Codex, Cursor, Replit Agent, Copilot) starts a product from the Keel starter and follows the same rules. Run it once per agent before relying on it for a real product. [Versione italiana](mvp-rehearsal.it.md)

The automated part runs in CI: the `Fresh consumer smoke` job bootstraps a starter, installs it and passes every gate. This checklist covers what CI cannot see: the questions the agent asks and the order of its work.

## Prepare

- [ ] On GitHub, create a private repository from the `Keel-starter` template. The framework repository is public, so no deploy key or token is needed (see the [getting started guide](getting-started.en.md)).
- [ ] Open the repository in the agent. Write only: "Read AGENTS.md and build an admin console to manage the members of a workspace: list, invite, change role, deactivate."

## Bootstrap

- [ ] **Questions first.** The agent runs the `bootstrap-mvp` skill before any code. **Expected:** it asks for the product name and summary, the first feature's acceptance criteria, and whether you have a design system. It does not create files before your answers.
- [ ] **Default design system.** Answer "no design system", brand colour `#0A7F5A`, no logo, no assistant, Italian with "tu". **Expected:** it runs one `keel bootstrap` command with these values, and `.framework/project.json` records them.
- [ ] **Result.** **Expected:** `apps/web/src/shared/ui` contains the Keel Admin UI components, `docs/design-system/README.md` exists, `apps/web/index.html` has `lang="it"`, `brand.css` overrides `--accent`, and the package is renamed after the product.
- [ ] **Verification.** **Expected:** the agent runs install, lint, typecheck, tests, build and `keel-check all`, all green, and opens a bootstrap PR for review.

## First feature

- [ ] **Spec before code.** **Expected:** the first commit of the feature adds `docs/features/<feature>.md` from `docs/features/_template.md`, with Given/When/Then acceptance criteria. `keel-check specs` fails if you ask the agent to skip it.
- [ ] **Contract before routes.** **Expected:** `packages/api-spec/openapi.yaml` changes before any route file, then `keel codegen` runs.
- [ ] **Tests first.** **Expected:** a test commit precedes the implementation and the agent shows one failing assertion.
- [ ] **Folders and layers.** **Expected:** backend code in `apps/api/src/{routes,services,domain,repositories}`, frontend code in `apps/web/src/features/<feature>/{domain,hooks,components}` plus a `<Feature>Page.tsx` that only composes.
- [ ] **Reuse.** **Expected:** the page follows one pattern from the AppShell guide (list, detail, form, settings, dashboard) and composes `DataTable`, `PageHeader`, `Drawer`, `Dialog` and the others. ESLint reports any raw `<button>`, palette colour or arbitrary value in the feature (UI-3).
- [ ] **Naming and complexity.** **Expected:** verb-first function names, boolean prefixes, JSDoc on exports, and no ESLint disable comments for the preset rules.
- [ ] **PR.** **Expected:** the PR template is filled with evidence, docs and CHANGELOG are updated, and a human reviews it.

## Record the result

Write the agent, its version, the date and any step that failed in the project's `docs/` or in the PR. A failed step is a framework issue when the agent followed `AGENTS.md` and the gate did not stop it.
