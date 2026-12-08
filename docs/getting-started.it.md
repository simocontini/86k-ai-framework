# Per iniziare

## 1. Installare il pacchetto

Usa Node.js 22.18 o successivo e una chiave SSH con accesso in lettura al
repository privato del framework. Installa il framework con ESLint 9 e
TypeScript 5.9 dalla radice del progetto quando sarà pubblicato il tag `v0.4.0`.

```sh
pnpm add -D "@86k/ai-framework@git+ssh://git@github.com/simocontini/86k-ai-framework.git#v0.4.0" "eslint@^9.39.5" "typescript@~5.9.3"
```

Prima della pubblicazione del tag, usa lo stesso URL con lo SHA completo di
un commit del framework che puoi scaricare. Sostituisci `FULL_COMMIT_SHA` nel comando.

```sh
pnpm add -D "@86k/ai-framework@git+ssh://git@github.com/simocontini/86k-ai-framework.git#FULL_COMMIT_SHA" "eslint@^9.39.5" "typescript@~5.9.3"
```

### Accesso al repository privato in GitHub Actions

1. Genera una coppia di chiavi Ed25519 con passphrase vuota per questo job di CI.
   In `86k-ai-framework`, aggiungi la chiave pubblica in **Settings → Deploy keys** e lascia
   deselezionato **Allow write access**. [Istruzioni GitHub per le deploy key](https://docs.github.com/en/authentication/connecting-to-github-with-ssh/managing-deploy-keys)
2. Nel repository del progetto, salva la chiave privata come segreto
   `FRAMEWORK_DEPLOY_KEY` in **Settings → Secrets and variables → Actions**.
   Tieni la chiave e il suo valore fuori da Git e dai log. Usa il segreto
   soltanto nei job che eseguono codice fidato e tienilo fuori dalle build dei fork.
   [Istruzioni GitHub per i segreti di Actions](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets)
3. Copia la voce Ed25519 ufficiale dell'host `github.com` in
   `.github/ssh/github-known-hosts` nel repository del progetto. Verifica e
   includi nel commit del workflow questa voce pubblica. [Chiavi host SSH e impronte di GitHub](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/githubs-ssh-key-fingerprints)

Nel job Ubuntu che esegue codice fidato, aggiungi questi passaggi dopo il
checkout e la configurazione di pnpm. Usano un file temporaneo per la chiave
privata, verificano la chiave host e tengono il comando obbligatorio di
installazione in un passaggio dedicato.

```yaml
- name: Prepare read-only framework access
  id: framework_ssh
  shell: bash
  env:
    FRAMEWORK_DEPLOY_KEY: ${{ secrets.FRAMEWORK_DEPLOY_KEY }}
  run: |
    set +x
    : "${FRAMEWORK_DEPLOY_KEY:?Configure the FRAMEWORK_DEPLOY_KEY Actions secret}"
    key=$(mktemp "$RUNNER_TEMP/86k-deploy-key.XXXXXX")
    trap 'rm -f -- "$key"' ERR
    chmod 600 "$key"
    printf '%s\n' "$FRAMEWORK_DEPLOY_KEY" > "$key"
    ssh_command="ssh -F /dev/null -i \"$key\" \
      -o BatchMode=yes -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes \
      -o UserKnownHostsFile=\"$PWD/.github/ssh/github-known-hosts\" -o GlobalKnownHostsFile=/dev/null"
    printf 'command=%s\nkey=%s\n' "$ssh_command" "$key" >> "$GITHUB_OUTPUT"
- name: Install
  env:
    GIT_SSH_COMMAND: ${{ steps.framework_ssh.outputs.command }}
  run: pnpm install --frozen-lockfile
- name: Remove temporary deploy key
  if: ${{ always() }}
  shell: bash
  env:
    FRAMEWORK_TEMP_KEY: ${{ steps.framework_ssh.outputs.key }}
  run: |
    if [[ "$FRAMEWORK_TEMP_KEY" == "$RUNNER_TEMP"/86k-deploy-key.* ]]; then
      rm -f -- "$FRAMEWORK_TEMP_KEY"
    fi
```

Il job `consumer-smoke` del framework installa un pacchetto creato dal checkout
corrente e può quindi essere eseguito prima della pubblicazione del tag.

## 2. Eseguire l'installer
```
pnpm exec 86k init                                   # tutti gli strumenti, profilo ts-fullstack, controlli attivi
pnpm exec 86k init --tools claude,codex,replit       # solo alcuni strumenti
pnpm exec 86k init --no-gates                        # prima l'adozione, i controlli CI dopo
pnpm exec 86k init --dry-run                         # mostra cosa cambierebbe
```

| Creato | Tipo |
|---|---|
| `AGENTS.md`, `CHANGELOG.md`, `docs/glossary.md`, `.github/pull_request_template.md` | del progetto: creati una volta, poi sono vostri |
| `eslint.config.mjs`, `.framework/config.json`, `approved-dependencies.json`, `action-pins.json`, `.github/workflows/ci.yml`, `.github/CODEOWNERS` | del progetto, solo con i controlli attivi |
| `.framework/standards/`, `.framework/methodology/`, `.framework/templates/adr/` | gestiti: copia delle regole |
| `.agents/skills/*` (Codex, Cursor, Copilot, Replit), `.claude/skills/*` (Claude Code) | gestiti: skill |
| `CLAUDE.md`, `replit.md`, `.cursor/rules/86k-framework.mdc`, `.github/copilot-instructions.md` | adattatori con il solo rimando, per gli strumenti selezionati |
| `.claude/settings.json` (chiavi unite), prima riga di `replit.md` | adattatori |
| `.framework/lock.json` | versione, strumenti e hash dei file gestiti |

Codex legge direttamente `AGENTS.md` alla radice. Gli adattatori degli altri strumenti indirizzano gli agenti allo stesso file. `86k-check adapters` e `86k status` segnalano rimandi mancanti e istruzioni aggiuntive negli adattatori. Durante l'aggiornamento, `86k sync` sostituisce gli adattatori generati rimasti intatti. Se segnala istruzioni locali, spostale in `AGENTS.md` e ripristina il rimando mostrato da `86k status`.

Compila in `AGENTS.md` la sezione del progetto, poi
sostituisci `@OWNER/tech-leads` in `CODEOWNERS`. Verifica che il progetto disponga
degli script previsti dal profilo (`typecheck`, `lint`, `test`, `test:e2e`,
`codegen` e `db:migrate`). Il blueprint `ts-fullstack-skeleton` fornisce gli script iniziali.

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
pnpm add -D "@86k/ai-framework@git+ssh://git@github.com/simocontini/86k-ai-framework.git#vX.Y.Z"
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
Configura una protezione del branch o un ruleset GitHub per `main`. Richiedi
pull request, almeno una review umana di approvazione e la review dei code owner
per i percorsi indicati in `CODEOWNERS`. Rendi obbligatorio il job `verify` del
workflow `CI`. Se usi il blueprint dedicato, richiedi anche `contract-and-db`.
Per il repository del framework, richiedi anche `Fresh consumer smoke`. Quando
selezioni i controlli obbligatori, verifica i nomi mostrati nella pull request.

## 7. Blueprint (punti di partenza opzionali)
```
pnpm exec 86k blueprints                                  # elenco
pnpm exec 86k init --blueprints ts-fullstack-skeleton,devcontainer,ci-contract-db
pnpm install --no-frozen-lockfile
pnpm exec 86k add iac-adr                                 # su un progetto già installato
```

| Blueprint | Crea | Regole |
|---|---|---|
| `devcontainer` | `.devcontainer/` (Node 22 + pnpm, PostgreSQL 16 con Compose e client PostgreSQL), `.env.example` | INF-1 |
| `ci-contract-db` | `.github/workflows/contract-and-db.yml` valida gli esempi di risposta OpenAPI, verifica il codice generato, applica le migrazioni e richiede zero file pendenti al secondo passaggio | API-2, DB-4 |
| `iac-adr` | `docs/adr/0001-production-platform.md` (checklist di decisione), `infra/README.md` | INF-2..INF-9 |
| `ts-fullstack-skeleton` | Workspace TypeScript con CRUD delle note, isolamento tramite `tenantId` e una regola per il titolo condivisa in `packages/notes-domain`. Include test unitari. | ARC, API, DB, TST |

I file dei blueprint appartengono al progetto. Applicali con `init` o `add`.
Con `add`, `--force` si applica soltanto ai blueprint richiesti. Durante
l'installazione normale i file esistenti vengono conservati. Scegli lo
strumento IaC e il provider nell'ADR.

Se trova un `package.json` nella radice del progetto, `ts-fullstack-skeleton`
aggiunge gli script e le impostazioni mancanti. Se i due manifest assegnano
valori diversi alla stessa chiave, l'installer segnala il conflitto e conserva
il valore del progetto, anche con `--force`. Viene conservato anche il riferimento
al framework fissato allo SHA di un commit.

Dopo `init`, o dopo un `add` che modifica i manifest del workspace, rigenera
`pnpm-lock.yaml` con `pnpm install --no-frozen-lockfile` dalla radice del progetto.
Rivedi e committa le modifiche del blueprint e il lockfile prima di eseguire
`pnpm install --frozen-lockfile` in CI.

Per rimuovere l'esempio Note, usa i percorsi indicati in `removable.notes` nel
manifest di `ts-fullstack-skeleton`. Rimuovi i file dell'esempio o sostituiscili
con una tua funzionalità e aggiorna i link nel README del progetto. Se cancelli
anche `packages/notes-domain`, rimuovi i
riferimenti nei manifest di API e web e aggiorna il lockfile. Conserva le
migrazioni già applicate (DB-1). Un checkout senza file di migrazione supera
il controllo del database se il registro è vuoto. Quando togli l'esempio, sostituisci lo script
di codegen con il generatore del contratto del progetto. `86k status` accetta
l'assenza dei file rimovibili e `86k sync` lascia intatti i file dei blueprint.

### Verificare l'esempio TypeScript

- `pnpm run typecheck` e `pnpm run lint` usano il `tsconfig.json` incluso.
- `pnpm run codegen` valida gli esempi OpenAPI e rigenera i validatori a runtime
  e i tipi TypeScript. `pnpm run codegen --check` verifica che i file generati
  nel repository siano aggiornati.
- `pnpm run test` verifica i confini HTTP, di dominio e del client. Configura i
  test nel browser del tuo progetto prima di rendere obbligatorio
  `pnpm run test:e2e`. Fino alla configurazione, il comando esce con un messaggio.
- Esegui `pnpm run db:migrate` con `DATABASE_URL` e il client PostgreSQL
  disponibili. `pnpm run db:migrate --expect-no-pending` fallisce se ci sono
  file da applicare. Ogni file SQL ha un checksum SHA-256. Per registrare il
  checksum iniziale in un registro precedente, verifica i file già applicati.

Quando usi `ci-contract-db`, aggiungi `pnpm run codegen --check`,
`pnpm run db:migrate` e `pnpm run db:migrate --expect-no-pending` a
`ci.requiredCommands` per renderli obbligatori nel controllo della policy.
Usa passaggi CI dedicati per i comandi obbligatori sulle pull request verso il
branch di base configurato.

## Riferimento dei controlli
| Comando | Blocca quando |
|---|---|
| `86k-check adapters` | i file gestiti dal framework mancano, sono stati modificati o sono di un'altra versione |
| `86k-check ci-policy` | le impostazioni di sicurezza dei workflow sono invalide o un comando obbligatorio manca, è condizionale o può fallire senza bloccare la CI |
| `86k-check dependencies` | una dipendenza è stata aggiunta o la sua dichiarazione è cambiata senza approvazione corrispondente (`--verify-registry` verifica su npm i pacchetti distribuiti tramite registry) |
| `86k-check docs` | è cambiato codice senza documentazione e senza `Docs-Impact: none - <motivo>` |
| `86k-check eslint-disables` | una direttiva inline disattiva tutte le regole o una regola del preset, oppure manca una motivazione specifica per una regola esterna |
| `86k-check rule-ids` | il codice o la documentazione citano un ID di regola assente dagli standard di base |
| `86k-check secrets` | le righe aggiunte sembrano credenziali, o sono committati file di chiavi/env (`--all` analizza tutta la repo) |
| `eslint` | complessità, dimensioni, nomi, confini fra livelli, JSDoc mancante, costrutti insicuri |

Per una dichiarazione di dipendenza modificata, indica in approvazione `name`,
`section` e `spec` esatti, oltre al motivo, all'approvatore e alla data. Il
workflow CI esegue anche `pnpm audit --prod --audit-level high` (SEC-15).
