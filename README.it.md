# Keel AI framework

Framework di sviluppo condiviso per team che costruiscono software con agenti AI
(Claude Code, Codex, Replit Agent, Cursor, Copilot). Un solo insieme di regole,
procedure e **controlli bloccanti**, perché ogni progetto e ogni strumento seguano
le stesse pratiche di architettura, nomi, complessità, sicurezza e documentazione.

Keel fornisce standard e strumenti di sviluppo. Ogni progetto sceglie il proprio
runtime e costruisce il proprio starter. I blueprint opzionali forniscono strumenti di sviluppo.

🇬🇧 [English version](README.md)

## Inizia qui

**Con Claude Code** (consigliato se è la prima volta):

1. Crea una cartella vuota per il tuo prodotto e apri Claude Code al suo interno.
2. Installa il plugin Keel:
   ```
   /plugin marketplace add simocontini/Keel
   /plugin install keel@keel
   ```
3. Scrivi `/keel-new` seguito da cosa vuoi costruire, per esempio `/keel-new una dashboard admin per il mio negozio`.
   Claude controlla gli strumenti, crea il progetto, ti fa qualche domanda e apre la prima pull request.

Poi, per ogni modifica:

| Comando | Quando |
|---|---|
| `/keel-feature <idea>` | una nuova funzione: spec, test prima, codice |
| `/keel-fix <problema>` | un errore o un controllo che fallisce |
| `/keel-done` | esegue tutti i controlli, rivede e apre la pull request |
| `/keel-help` | ti dice a che punto è il progetto e cosa fare dopo |

Se un altro plugin usa già uno di questi nomi, scrivilo con il prefisso del plugin, per esempio `/keel:keel-new`.
In un progetto che ha già del codice, `/keel-new` propone di aggiungere Keel senza riscrivere il tuo codice.

**Con un altro agente** (Codex, Cursor, Replit Agent): parti dal template `Keel-starter`, vedi la
[guida introduttiva](docs/getting-started.it.md). **Per integrare Keel a mano**: [Avvio rapido](#avvio-rapido).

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
| Skill | `skills/` | `write-spec`, `plan-work`, `new-feature`, `new-endpoint`, `new-migration`, `tdd`, `debug-systematically`, `verify-done`, `review-change`, `refactor-complexity`, `update-dependency`, `update-docs`, `security-review`, `write-adr`, `adopt-keel`, `bootstrap-mvp` |
| Controlli | `eslint/`, `checks/`, `bin/` | Preset ESLint (complessità, dimensioni, nomi, confini fra livelli, JSDoc) e controlli `keel-check` (adapters, api, ci-policy, dependencies, docs, eslint-disables, project, rule-ids, secrets, specs, tests) |
| Template | `templates/` | Workflow CI, template PR, CODEOWNERS, template ADR, configurazione `.framework/` |
| Installer | `installer/`, `bin/keel.mjs` | `keel init/sync/status`: copia delle regole, skill e adattatori per Claude Code, Codex, Replit, Cursor, Copilot ([ADR-0004](docs/adr/0004-adapters-and-vendored-rules.md)) |
| Plugin Claude | `.claude-plugin/`, `plugins/keel/`, `plugins/keel-guard/` | Marketplace `keel`: il plugin `keel` (comandi, skill, suggerimento a inizio sessione) e il plugin di hook `keel-guard` ([ADR-0010](docs/adr/0010-claude-code-plugin.md)) |
| Blueprint | `blueprints/` | Strumenti opzionali: `devcontainer`, `ci-contract-db`, `iac-adr` ([ADR-0005](docs/adr/0005-blueprints-and-optional-iac.md)) |

Le regole (`standards/`), le skill e gli ADR sono in inglese; guide e metodologia in inglese e italiano.

Consulta le [skill consigliate](docs/methodology/recommended-skills.it.md) quando apri un progetto e chiedi conferma prima di installare skill esterne.

La [struttura TypeScript](standards/profiles/ts-fullstack/structure.md) contiene i README delle cartelle e gli strumenti Keel. L’[esempio Note](examples/notes/README.md) resta in questo repository.

## Avvio rapido

Il repository del framework è pubblico: installalo via HTTPS da un tag di rilascio, senza
chiavi SSH né deploy key. Per provare una revisione non rilasciata, sostituisci `v0.5.0`
nel comando con lo SHA completo del commit. Vedi la [guida all'installazione](docs/getting-started.it.md).

```sh
pnpm add -D "@keel/ai-framework@git+https://github.com/simocontini/Keel.git#v0.5.0" "eslint@^9.39.5" "typescript@~5.9.3"
pnpm exec keel init
pnpm exec keel-check all --base origin/main
```

In Claude Code installa il plugin `keel` come in [Inizia qui](#inizia-qui): abilita anche gli hook di `keel-guard`.

```js
// eslint.config.mjs
import { createConfig } from "@keel/ai-framework/eslint";
export default createConfig({ typed: true, tsconfigRootDir: import.meta.dirname });
```

## Roadmap
- **v0.1** — standard, metodologia, skill, preset ESLint, `keel-check`, template.
- **v0.2** — installer `keel init/sync/status`; adattatori per Claude Code, Codex, Replit, Cursor, Copilot; marketplace Claude con il plugin di hook `keel-guard`; controllo `adapters`.
- **v0.3** — blueprint: devcontainer/docker-compose con Postgres, template di progetto `ts-fullstack-skeleton`, IaC opzionale tramite ADR; workflow CI per contratto e migrazioni; standard INF.
- **v0.4** — esempio delle note, file rimovibili nei blueprint e installazione in progetti esistenti. [Note di rilascio](docs/releases/v0.5.0.it.md)
- **v0.5** — plugin `keel` per Claude Code con i comandi `/keel-*` e le skill di Keel, per chi usa il framework per la prima volta; skill di flusso per spec, piano, verifica, review, adozione e aggiornamento delle dipendenze. [Note di rilascio](docs/releases/v0.5.0.it.md)
- **Prossimi passi** — server MCP, template Replit, ESLint 10 e report di `keel sync` guidato dal changelog.

Per provare importazione e sessione Agent, usa la [checklist per Replit](docs/replit-rehearsal.it.md). Per verificare un agente su un nuovo prodotto, usa la [prova di un nuovo MVP](docs/mvp-rehearsal.it.md).

## Sviluppo
```
pnpm install --frozen-lockfile
pnpm run lint
pnpm run test
node bin/keel-check.mjs all --base origin/main
```
Regole per modificare il framework: [AGENTS.md](AGENTS.md).
