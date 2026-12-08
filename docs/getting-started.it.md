# Per iniziare

## 1. Installare il pacchetto
```
pnpm add -D "@86k/ai-framework@github:simocontini/86k-ai-framework#v0.3.0" eslint typescript
```
La CI deve poter leggere la repo privata (deploy key o token a grana fine).

## 2. Eseguire l'installer
```
pnpm exec 86k init                                   # tutti gli strumenti, profilo ts-fullstack, controlli attivi
pnpm exec 86k init --tools claude,codex,replit       # solo alcuni strumenti
pnpm exec 86k init --no-gates                        # prima l'adozione, i controlli CI dopo
pnpm exec 86k init --dry-run                         # mostra cosa cambierebbe
```

| Creato | Tipo |
|---|---|
| `AGENTS.md`, `CLAUDE.md`, `CHANGELOG.md`, `docs/glossary.md`, `.github/pull_request_template.md` | del progetto: creati una volta, poi sono vostri |
| `eslint.config.mjs`, `.framework/config.json`, `approved-dependencies.json`, `action-pins.json`, `.github/workflows/ci.yml`, `.github/CODEOWNERS` | del progetto, solo con i controlli attivi |
| `.framework/standards/`, `.framework/methodology/`, `.framework/templates/adr/` | gestiti: copia delle regole |
| `.agents/skills/*` (Codex, Cursor, Copilot, Replit), `.claude/skills/*` (Claude Code) | gestiti: skill |
| `.cursor/rules/86k-framework.mdc`, `.github/copilot-instructions.md` (generato da AGENTS.md) | gestiti: adattatori |
| `.claude/settings.json` (chiavi unite), prima riga di `replit.md` | adattatori |
| `.framework/lock.json` | versione, strumenti e hash dei file gestiti |

Poi: compilare in `AGENTS.md` il paragrafo del progetto e le regole specifiche, sostituire `@OWNER/tech-leads`
in `CODEOWNERS`, aggiungere gli script previsti dal profilo (`typecheck`, `lint`, `test`, `test:e2e`, `codegen`, `db:migrate`).

## 3. Plugin di controllo per Claude Code
`86k init --tools claude` abilita in `.claude/settings.json` il plugin `86k-guard` del marketplace `86k`.
Dopo aver accettato la fiducia nella cartella, ogni persona lo installa una volta:
```
claude plugin install 86k-guard@86k --scope project
```
Hook: lint di ogni file modificato (gli errori tornano a Claude); blocco di `eslint-disable`/`@ts-ignore`, test
saltati, `--no-verify`, push dello schema, `curl | sh`, scritture su `.env`/chiavi e sui file gestiti; richiesta di
conferma prima di aggiungere dipendenze, di un force push e di modifiche alla configurazione dei controlli.
Gli altri strumenti si appoggiano ai controlli della CI.

## 4. Primo avvio su codice esistente
```
pnpm exec 86k-check dependencies --init     # approva le dipendenze attuali come baseline
pnpm exec 86k-check all --base origin/main
pnpm run lint
```
Errori di lint sul codice esistente: **non** disattivare le regole. Correggerli (skill `refactor-complexity`) oppure
aggiungere un'eccezione per percorso in `eslint.config.mjs`, motivata da un ADR con data di scadenza.

## 5. Aggiornare
```
pnpm add -D "@86k/ai-framework@github:simocontini/86k-ai-framework#vX.Y.Z"
pnpm exec 86k sync        # riscrive i file gestiti; quelli del progetto restano intatti
pnpm exec 86k status
```
Leggi il `CHANGELOG.md` del framework prima di aggiornare. Il pacchetto installato
fornisce le nuove versioni del preset ESLint e dei controlli. `86k sync` aggiorna
regole, skill e adattatori gestiti. Rivedi il diff e salvalo in un commit.

Per una correzione di sicurezza in un blueprint già copiato, installa la nuova
versione in un progetto temporaneo con lo stesso blueprint. Confronta i file
interessati, applica la correzione nel tuo progetto insieme al test di regressione
ed esegui i controlli pertinenti. Conserva le personalizzazioni dell'applicazione
e lascia intatte le migrazioni già applicate (DB-1).

## 6. Proteggere main
Protezione del branch `main`: controllo `CI / verify` obbligatorio, una review approvata, review dei CODEOWNERS.

## 7. Blueprint (punti di partenza opzionali)
```
pnpm exec 86k blueprints                                  # elenco
pnpm exec 86k init --blueprints ts-fullstack-skeleton,devcontainer,ci-contract-db
pnpm exec 86k add iac-adr                                 # su un progetto già installato
```

| Blueprint | Crea | Regole |
|---|---|---|
| `devcontainer` | `.devcontainer/` (Node 22 + pnpm, PostgreSQL 16 con compose), `.env.example` | INF-1 |
| `ci-contract-db` | `.github/workflows/contract-and-db.yml`: codegen senza differenze, migrazioni applicate due volte su un Postgres vuoto | API-2, DB-4 |
| `iac-adr` | `docs/adr/0001-production-platform.md` (checklist di decisione), `infra/README.md` | INF-2..INF-9 |
| `ts-fullstack-skeleton` | Workspace TypeScript con CRUD delle note, isolamento tramite `tenantId` e una regola per il titolo condivisa in `packages/notes-domain`. Include test unitari. | ARC, API, DB, TST |

I file dei blueprint appartengono al progetto. Applicali con `init` o `add`.
Con `add`, `--force` si applica soltanto ai blueprint richiesti. Durante
l'installazione normale i file esistenti vengono conservati. Scegli lo
strumento IaC e il provider nell'ADR.

Per rimuovere l'esempio Note, usa i percorsi indicati in `removable.notes` nel
manifest di `ts-fullstack-skeleton`. Rimuovi i file dell'esempio o sostituiscili
con una tua funzionalità e aggiorna i link nel README del progetto. Se cancelli
anche `packages/notes-domain`, rimuovi i
riferimenti nei manifest di API e web e aggiorna il lockfile. Conserva le
migrazioni già applicate (DB-1). In un checkout privo di file di migrazione non
ci sono operazioni da applicare. `86k status` accetta l'assenza dei file rimovibili
e `86k sync` lascia intatti i file dei blueprint.

## Riferimento dei controlli
| Comando | Blocca quando |
|---|---|
| `86k-check adapters` | i file gestiti dal framework mancano, sono stati modificati o sono di un'altra versione |
| `86k-check ci-policy` | i workflow usano tag invece di SHA, permessi in più, eventi privilegiati, segreti inoltrati, `continue-on-error`, o manca un comando obbligatorio |
| `86k-check dependencies` | è stata aggiunta una dipendenza senza approvazione (`--verify-registry` verifica anche che esista su npm) |
| `86k-check docs` | è cambiato codice senza documentazione e senza `Docs-Impact: none - <motivo>` |
| `86k-check rule-ids` | il codice o la documentazione citano un ID di regola assente dagli standard di base |
| `86k-check secrets` | le righe aggiunte sembrano credenziali, o sono committati file di chiavi/env (`--all` analizza tutta la repo) |
| `eslint` | complessità, dimensioni, nomi, confini fra livelli, JSDoc mancante, costrutti insicuri |
