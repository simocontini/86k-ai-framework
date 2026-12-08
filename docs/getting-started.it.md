# Per iniziare

## 0. Avviare un nuovo prodotto dalla starter

Per un nuovo prodotto (MVP) non installare il framework a mano e non
sviluppare in questa repository. Su GitHub apri la repository privata
`86k-mvp-starter`, scegli **Use this template**, dai alla nuova repository il
nome del prodotto e aprila nel tuo agente di sviluppo (Claude Code, Codex,
Cursor o Replit Agent).

La starter contiene già l'installazione del framework. Alla prima apertura
l'agente legge `AGENTS.md`, non trova `.framework/project.json` ed esegue la
skill `bootstrap-mvp`. La skill chiede:

1. il nome del prodotto, una frase che lo descrive e i criteri di accettazione della prima funzionalità;
2. se hai un design system. Se non lo hai usa il default 86k Admin UI e chiede
   il colore del brand, il logo, se il prodotto ha un assistente IA e la lingua
   dell'interfaccia.

Poi esegue il comando deterministico. Il comando rinomina il progetto, installa
l'app web `web-vite-shadcn` (React, Vite, Tailwind v4, primitive shadcn/ui sui
token 86k), aggiunge i componenti 86k Admin UI e la loro documentazione quando
si sceglie quel design system, applica il colore del brand e la lingua
dell'interfaccia, pre-approva le dipendenze esatte del blueprint e registra le
risposte (DOC-12):

```sh
pnpm exec 86k bootstrap --name "Acme console" --summary "Back office per gli operatori Acme" \
  --design 86k-admin-ui --accent "#2557D6" --assistant no --locale it-tu
```

| Opzione | Valori | Predefinito |
|---|---|---|
| `--design` | `86k-admin-ui`, `custom` (richiede `--source <percorso>`) | `86k-admin-ui` |
| `--accent` | colore esadecimale | `#2557D6` |
| `--logo` | percorso di un SVG nel progetto | nessuno |
| `--assistant` | `yes`, `no` | `no` |
| `--locale` | `it-tu`, `it-lei`, `en` | `it-tu` |
| `--tools`, `--dry-run`, `--force` | come per `86k init`; `--force` sostituisce un file di progetto esistente | |

`86k status` avvisa finché il file di progetto manca, e `86k-check project`
fallisce quando il file non rispetta lo schema o punta a file inesistenti. Nella starter `project.required` vale
true in `.framework/config.json`, quindi il controllo fallisce anche finché il file manca.
Le sezioni seguenti riguardano l'adozione del framework in un progetto esistente.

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

Compila la sezione del progetto in `AGENTS.md` e indica il tuo team in `CODEOWNERS`. La [mappa delle cartelle](../standards/profiles/ts-fullstack/structure.md) elenca le directory che `86k init` crea con un README di una riga. L'installer integra gli script di qualità in un `package.json` esistente, segnala i conflitti e conserva i valori del progetto. Configura gli script per test, API e migrazioni in base al runtime scelto. `86k status` segnala le cartelle mancanti come errori e i livelli inattesi come avvisi.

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
pnpm exec 86k init --blueprints devcontainer,ci-contract-db
pnpm install --no-frozen-lockfile
pnpm exec 86k add iac-adr                                 # su un progetto già installato
```

| Blueprint | Crea | Regole |
|---|---|---|
| `devcontainer` | `.devcontainer/` (Node 22 + pnpm, PostgreSQL 16 con Compose e client PostgreSQL), `.env.example` | INF-1 |
| `ci-contract-db` | `.github/workflows/contract-and-db.yml` valida gli esempi di risposta OpenAPI, verifica il codice generato, applica le migrazioni e richiede zero file pendenti al secondo passaggio | API-2, DB-4 |
| `iac-adr` | `docs/adr/0001-production-platform.md` (checklist di decisione), `infra/README.md` | INF-2..INF-9 |
| `web-vite-shadcn` | `apps/web`: React, Vite, React Router, Tailwind v4, primitive shadcn/ui in `shared/ui/primitives`, token 86k e personalizzazione del brand, Vitest con LCOV nella radice. Applicato da `86k bootstrap`. | UI-1, UI-2, ARC-5, TST-1 |
| `86k-admin-ui` | Il design system predefinito: 30 componenti in `apps/web/src/shared/ui` (AppShell, DataTable, Dialog, Drawer, FormField, Toast e gli altri) con i test, e la documentazione in `docs/design-system`. Applicato da `86k bootstrap --design 86k-admin-ui`. | UI-1, UI-2, ARC-5 |

I file dei blueprint appartengono al progetto. Applicali con `init` o `add`.
Con `add`, `--force` si applica soltanto ai blueprint richiesti. Durante
l'installazione normale i file esistenti vengono conservati. Scegli lo
strumento IaC e il provider nell'ADR.

Dopo l'installazione, rigenera e committa `pnpm-lock.yaml` prima di usare `--frozen-lockfile`. Il nome storico `ts-fullstack-skeleton` resta disponibile come alias della struttura predefinita. L'[esempio Note](../examples/notes/README.md) vive nel sorgente del framework e la CI lo usa esplicitamente. L'installer non lo copia. Nei progetti esistenti, i file già copiati restano codice del progetto. Per creare le cartelle mancanti, riesegui `86k init` con gli strumenti e i controlli originari mostrati da `86k status` e rivedi il diff.

Quando usi `ci-contract-db`, aggiungi `pnpm run codegen --check`,
`pnpm run db:migrate` e `pnpm run db:migrate --expect-no-pending` a
`ci.requiredCommands` per renderli obbligatori nel controllo della policy.
Usa passaggi CI dedicati per i comandi obbligatori sulle pull request verso il
branch di base configurato.

## 8. Progettare e verificare l'API

1. Scrivi la specifica della funzionalità, poi dichiara le operazioni HTTP in `packages/api-spec/openapi.yaml`. Segui lo [standard API](../standards/core/10-api-contracts.md) per percorsi versionati, autenticazione, paginazione, codici di stato, idempotenza e Problem Details.
2. Esegui `pnpm exec 86k codegen` prima di scrivere implementazione o test. Committa le dichiarazioni TypeScript, i validatori eseguibili e il client fetch generati in `packages/contracts/src/generated`. Dichiara `ajv` e `ajv-formats` come dipendenze runtime del workspace dei contratti quando importa gli helper dei validatori generati, e registra le relative approvazioni.
3. Nei test di integrazione, genera `.framework/routes.json` dalle route effettivamente registrate. Il formato è `{ "routes": [{ "method": "GET", "path": "/api/v1/notes/{id}", "operationId": "getNote" }] }`. Usa `writeRouteManifest(cwd, routes)` da `@86k/ai-framework/api` oppure produci lo stesso formato nel tuo adattatore. Aggiungi il file a `.gitignore` ed esegui il test prima del controllo del framework.
4. Configura il client generato in `apps/web/src/shared/api`. Gli hook delle funzionalità usano quel punto d'ingresso. Il client verifica stato, media type e corpo delle risposte, inclusi gli errori documentati.

Esegui `pnpm exec 86k codegen --check` per verificare i file generati o `pnpm exec 86k check api --base origin/main` per verificare anche contratto, esempi, parità delle route e avanzamento della versione in caso di modifiche incompatibili. Il workflow distribuito installa il binario di confronto fissato e ne controlla lo SHA-256. Per i controlli locali aggiungi oasdiff 1.42.0 al PATH o imposta `FRAMEWORK_OASDIFF` sul binario verificato. Se aggiorni un workflow esistente, copia il nuovo passo di installazione e sposta `86k-check all` dopo i test che scrivono l'inventario. [Release di oasdiff](https://github.com/oasdiff/oasdiff/releases/tag/v1.42.0)

Il profilo incluso usa un singolo file OpenAPI 3.1 con riferimenti interni, corpi JSON e parametri scalari in path, query e header. Registra eventuali altri media type, strutture degli schemi o requisiti di serializzazione in un ADR prima di estendere il profilo del progetto.

## 9. Verificare i test sui file modificati

Esegui i test del progetto con output LCOV e poi `pnpm exec 86k check tests --base origin/main`. Il controllo riguarda le modifiche committate al codice di produzione in services, domain, routes, repositories e features. Richiede un test modificato con lo stesso nome base, accanto al file o sotto una cartella di test, oppure associato a una suite configurata. Ogni file deve raggiungere la soglia configurata sulle proprie righe eseguibili.

Il report predefinito è `coverage/lcov.info` e la soglia minima è 80%. Imposta `tests.coverageReport`, `tests.minLineCoverage` ed eventuali `tests.mappings` in `.framework/config.json`. Una mappatura è un oggetto come `{ "source": "apps/api/src/routes/note-*.ts", "tests": ["apps/api/src/routes/notes-http.test.ts"] }`. Genera copertura e inventario delle route durante i test in CI, tieni gli artefatti di copertura fuori da Git ed esegui poi i controlli del framework.

In un caso eccezionale inserisci la riga visibile `Tests-Waiver: <motivazione specifica>` e le prove a supporto nel corpo della PR per il revisore umano. Il runner legge il payload della pull request GitHub. Per riprodurlo localmente, passa `--pr-body <file>`. Gli altri controlli vengono eseguiti. Vedi lo [standard sui test](../standards/core/05-testing.md).

## 10. Verificare le skill consigliate

Alla prima apertura del progetto, leggi la [guida alle skill consigliate](methodology/recommended-skills.it.md). `86k status` emette un avviso quando non rileva un set di skill nei file del progetto. Controlla i plugin dello strumento e chiedi conferma prima di installare. La procedura di sviluppo segue le regole 86k.

La [prova manuale su Replit](replit-rehearsal.it.md) descrive il flusso completo e i risultati attesi. La [prova di un nuovo MVP](mvp-rehearsal.it.md) verifica che qualsiasi agente parta dallo starter con le stesse domande, cartelle e controlli.

## Riferimento dei controlli
| Comando | Blocca quando |
|---|---|
| `86k check tests` | un file di produzione modificato non ha un test corrispondente o la copertura minima |
| `86k check api` | contratto, esempi, file generati, inventario delle route o compatibilità di versione non validi |
| `86k-check adapters` | i file gestiti dal framework mancano, sono stati modificati o sono di un'altra versione |
| `86k-check ci-policy` | le impostazioni di sicurezza dei workflow sono invalide o un comando obbligatorio manca, è condizionale o può fallire senza bloccare la CI |
| `86k-check dependencies` | una dipendenza è stata aggiunta o la sua dichiarazione è cambiata senza approvazione corrispondente (`--verify-registry` verifica su npm i pacchetti distribuiti tramite registry) |
| `86k-check docs` | è cambiato codice senza documentazione e senza `Docs-Impact: none - <motivo>` |
| `86k-check eslint-disables` | una direttiva inline disattiva tutte le regole o una regola del preset, oppure manca una motivazione specifica per una regola esterna |
| `86k-check project` | `.framework/project.json` esiste ma non rispetta lo schema o punta a file inesistenti |
| `86k-check specs` | il codice in `features/<nome>/` cambia senza `docs/features/<nome>.md`, la specifica non ha un elenco "Criteri di accettazione" (o "Acceptance criteria") oppure è stata committata dopo il codice (`Spec-Impact: none - <motivo>` la esenta) |
| `86k-check rule-ids` | il codice o la documentazione citano un ID di regola assente dagli standard di base |
| `86k-check secrets` | le righe aggiunte sembrano credenziali, o sono committati file di chiavi/env (`--all` analizza tutta la repo) |
| `eslint` | complessità, dimensioni, nomi, confini fra livelli, JSDoc mancante, costrutti insicuri |

Per una dichiarazione di dipendenza modificata, indica in approvazione `name`,
`section` e `spec` esatti, oltre al motivo, all'approvatore e alla data. Il
workflow CI esegue anche `pnpm audit --prod --audit-level high` (SEC-15).
