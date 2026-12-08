# 86k AI framework

Framework di sviluppo condiviso per team che costruiscono software con agenti AI
(Claude Code, Codex, Replit Agent, Cursor, Copilot). Un solo insieme di regole,
procedure e **controlli bloccanti**, perché ogni progetto e ogni strumento seguano
le stesse pratiche di architettura, nomi, complessità, sicurezza e documentazione.

86k fornisce standard e strumenti di sviluppo. Ogni progetto sceglie il proprio
runtime e costruisce il proprio starter. I blueprint opzionali forniscono strumenti di sviluppo.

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
| Standard | `standards/` | Regole con ID stabili: ARC, NAM, CPX, CMT, TST, DOC, SEC, DEP, GIT, API, DB, ERR, INF; profilo `ts-fullstack` con la struttura delle cartelle FE/BE |
| Metodologia | `docs/methodology/` | Flusso a stati, classi di compito S/M/L, Definition of Done |
| Skill | `skills/` | `new-feature`, `new-endpoint`, `new-migration`, `refactor-complexity`, `update-docs`, `security-review`, `write-adr` |
| Controlli | `eslint/`, `checks/`, `bin/` | Preset ESLint (complessità, dimensioni, nomi, confini fra livelli, JSDoc) e controlli `86k-check` (adapters, api, ci-policy, dependencies, docs, eslint-disables, project, rule-ids, secrets, specs, tests) |
| Template | `templates/` | Workflow CI, template PR, CODEOWNERS, template ADR, configurazione `.framework/` |
| Installer | `installer/`, `bin/86k.mjs` | `86k init/sync/status`: copia delle regole, skill e adattatori per Claude Code, Codex, Replit, Cursor, Copilot ([ADR-0004](docs/adr/0004-adapters-and-vendored-rules.md)) |
| Plugin Claude | `.claude-plugin/`, `plugins/86k-guard/` | Marketplace `86k` con il plugin di hook `86k-guard` |
| Blueprint | `blueprints/` | Strumenti opzionali: `devcontainer`, `ci-contract-db`, `iac-adr` ([ADR-0005](docs/adr/0005-blueprints-and-optional-iac.md)) |

Le regole (`standards/`), le skill e gli ADR sono in inglese; guide e metodologia in inglese e italiano.

Consulta le [skill consigliate](docs/methodology/recommended-skills.it.md) quando apri un progetto e chiedi conferma prima di installare skill esterne.

La [struttura TypeScript](standards/profiles/ts-fullstack/structure.md) contiene i README delle cartelle e gli strumenti 86k. L’[esempio Note](examples/notes/README.md) resta in questo repository.

## Avvio rapido

Usa il tag `v0.4.0` quando sarà pubblicato. Fino ad allora, sostituisci `v0.4.0`
nel comando con lo SHA completo di un commit del framework che puoi scaricare e
che contiene le modifiche che ti servono. Per l'accesso al repository privato,
consulta la [guida all'installazione](docs/getting-started.it.md).

```sh
pnpm add -D "@86k/ai-framework@git+ssh://git@github.com/simocontini/86k-ai-framework.git#v0.4.0" "eslint@^9.39.5" "typescript@~5.9.3"
pnpm exec 86k init
pnpm exec 86k-check all --base origin/main
```

Plugin di controllo per Claude Code:
```
/plugin marketplace add simocontini/86k-ai-framework
/plugin install 86k-guard@86k
```

```js
// eslint.config.mjs
import { createConfig } from "@86k/ai-framework/eslint";
export default createConfig({ typed: true, tsconfigRootDir: import.meta.dirname });
```

## Roadmap
- **v0.1** — standard, metodologia, skill, preset ESLint, `86k-check`, template.
- **v0.2** — installer `86k init/sync/status`; adattatori per Claude Code, Codex, Replit, Cursor, Copilot; marketplace Claude con il plugin di hook `86k-guard`; controllo `adapters`.
- **v0.3** — blueprint: devcontainer/docker-compose con Postgres, template di progetto `ts-fullstack-skeleton`, IaC opzionale tramite ADR; workflow CI per contratto e migrazioni; standard INF.
- **v0.4** — esempio delle note, file rimovibili nei blueprint e installazione in progetti esistenti. [Note di rilascio](docs/releases/v0.4.0.it.md)
- **Prossimi passi** — ESLint 10 e report di `86k sync` guidato dal changelog.

Per provare importazione e sessione Agent, usa la [checklist per Replit](docs/replit-rehearsal.it.md). Per verificare un agente su un nuovo prodotto, usa la [prova di un nuovo MVP](docs/mvp-rehearsal.it.md).

## Sviluppo
```
pnpm install --frozen-lockfile
pnpm run lint
pnpm run test
node bin/86k-check.mjs all --base origin/main
```
Regole per modificare il framework: [AGENTS.md](AGENTS.md).
