# 86k AI framework

Framework di sviluppo condiviso per team che costruiscono software con agenti AI
(Claude Code, Codex, Replit Agent, Cursor, Copilot). Un solo insieme di regole,
procedure e **controlli bloccanti**, perché ogni progetto e ogni strumento seguano
le stesse pratiche di architettura, nomi, complessità, sicurezza e documentazione.

🇬🇧 [English version](README.md)

## Principi
1. **Una fonte di verità per tutti gli strumenti** — `AGENTS.md` + Agent Skills, adattatori minimi per strumento ([ADR-0001](docs/adr/0001-cross-tool-open-standards.md)).
2. **Prima i controlli** — ogni MUST ha un controllo, e i controlli bloccano ([ADR-0002](docs/adr/0002-enforcement-first-blocking-gates.md)).
3. **Stesso flusso per persone e agenti** — classificare, specificare, test prima, implementare, verificare, documentare, review umana ([flusso](docs/methodology/workflow.it.md)).
4. **Versionato come il codice** — tag git, semver, changelog ([ADR-0003](docs/adr/0003-distribution-and-languages.md)).

## Contenuto

| Livello | Percorso | Contenuto |
|---|---|---|
| Costituzione | `templates/AGENTS.md` | Principi e regole inderogabili da cui parte ogni progetto |
| Standard | `standards/` | Regole con ID stabili: ARC, NAM, CPX, CMT, TST, DOC, SEC, DEP, GIT, API, DB, ERR; profilo `ts-fullstack` con la struttura delle cartelle FE/BE |
| Metodologia | `docs/methodology/` | Flusso a stati, classi di compito S/M/L, Definition of Done |
| Skill | `skills/` | `new-feature`, `new-endpoint`, `new-migration`, `refactor-complexity`, `update-docs`, `security-review`, `write-adr` |
| Controlli | `eslint/`, `checks/`, `bin/` | Preset ESLint (complessità, dimensioni, nomi, confini fra livelli, JSDoc) e controlli `86k-check` (ci-policy, dependencies, docs, secrets) |
| Template | `templates/` | Workflow CI, template PR, CODEOWNERS, template ADR, configurazione `.framework/` |

Le regole (`standards/`), le skill e gli ADR sono in inglese; guide e metodologia in inglese e italiano.

## Avvio rapido
Vedi [docs/getting-started.it.md](docs/getting-started.it.md).

```
pnpm add -D "@86k/ai-framework@github:simocontini/86k-ai-framework#v0.1.0" eslint typescript
pnpm exec 86k-check all --base origin/main
```

## Roadmap
- **v0.1** (questa versione) — standard, metodologia, skill, preset ESLint, `86k-check`, template.
- **v0.2** — installer `86k init`; adattatori (plugin Claude Code + marketplace con hook, Codex, Replit, Cursor, Copilot); prima adozione su Laboria.
- **v0.3** — blueprint: devcontainer/docker-compose con Postgres, template di progetto, IaC opzionale tramite ADR; template CI per contratto e migrazioni.

## Sviluppo
```
pnpm install --frozen-lockfile
pnpm run lint
pnpm run test
node bin/86k-check.mjs all --base origin/main
```
Regole per modificare il framework: [AGENTS.md](AGENTS.md).
