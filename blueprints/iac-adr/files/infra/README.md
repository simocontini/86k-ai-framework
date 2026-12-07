# infra/

Infrastructure as code for non-development environments. The tool and provider are chosen in
`docs/adr/0001-production-platform.md`; until that ADR is accepted this folder stays empty.

## Rules (standard INF)
- Every non-dev environment is defined here; console changes are forbidden or immediately codified (INF-2).
- Changes go through a PR with the plan/preview output attached (INF-4).
- `apply` runs only from the pipeline after human approval; never from a laptop or an AI agent (INF-3, SEC-A5).
- Provider, module and image versions are pinned; production images by digest (INF-5, INF-9).
- State is remote, encrypted and locked (INF-6). Secrets come from the secret manager, never from files here (INF-7).
- Layout: `infra/modules/` reusable modules, `infra/envs/<env>/` one root per environment.
