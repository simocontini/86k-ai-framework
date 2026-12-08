# Provare il flusso Keel su Replit

Usa un repository GitHub temporaneo con un commit iniziale vuoto. Importalo da GitHub in Replit. In Shell, confronta `node --version` e `pnpm --version` con la [guida all'installazione](getting-started.it.md). Usa un tag del framework pubblicato o lo SHA di un commit accessibile. Il repository del framework è pubblico, quindi non serve configurare l'accesso.

## Prima della funzionalità

- [ ] Installa la dipendenza del framework ed esegui `pnpm exec keel init --tools replit`. Verifica che `replit.md` rimandi Agent ad `AGENTS.md` alla radice. **Risultato atteso** Sono presenti i README delle cartelle del profilo e gli strumenti. La funzionalità Note e il contratto API sono ancora assenti.
- [ ] Esegui `pnpm exec keel status`. Chiedi ad Agent di leggere `AGENTS.md` e creare le Note isolate per tenant. Controlla le [skill consigliate](methodology/recommended-skills.it.md). **Risultato atteso** Le skill mancanti generano avvisi e Agent propone i comandi e attende l'autorizzazione prima di installare skill esterne.
- [ ] Committa la configurazione del framework e crea un branch per la funzionalità. Dopo aver aggiunto gli strumenti approvati, rigenera il lockfile pnpm. Usa PostgreSQL temporaneo e un binario oasdiff locale verificato. **Risultato atteso** La baseline contiene solo framework e strumenti. [Istruzioni di progetto Replit](https://docs.replit.com/features/project-setup/replit-dot-md)

## Seguire gli otto passi

1. **Specifica.** Scrivi `docs/features/notes.md` con criteri di accettazione per CRUD, validazione del titolo e isolamento per tenant. **Risultato atteso** Il primo commit della funzionalità contiene la specifica prima del codice applicativo.
2. **Contratto.** Scrivi `packages/api-spec/openapi.yaml` con operazioni versionate, requisiti di sessione, paginazione limitata e Problem Details. **Risultato atteso** Gli esempi di successo ed errore sono validi e i file delle route sono ancora assenti.
3. **Generazione.** Esegui `pnpm exec keel codegen` e ripetilo con `--check`. **Risultato atteso** Client, tipi e validatori eseguibili vengono creati in `packages/contracts/src/generated`. Il controllo di aggiornamento passa.
4. **Test che falliscono.** Scrivi i test di dominio, servizio, HTTP, UI e migrazione. Esegui un test sul titolo vuoto e osserva che fallisce per il comportamento assente. **Risultato atteso** Almeno un'asserzione fallisce prima dell'implementazione reale. I casi HTTP includono sessione assente, ruolo insufficiente e accesso a un altro tenant.
5. **Implementazione.** Aggiungi i file della funzionalità Note nelle cartelle documentate. L'hook usa il client generato tramite `shared/api`. **Risultato atteso** Il test precedente passa e il test del router scrive l'inventario delle route effettivamente registrate.
6. **Verifica.** Esegui i comandi qui sotto. **Risultato atteso** Passano lint tipizzato, TypeScript, test, audit delle dipendenze di produzione e tutti i controlli del framework. La seconda esecuzione delle migrazioni PostgreSQL applica zero file.
7. **Documentazione.** Aggiorna i documenti della funzionalità e delle API, il changelog e gli ADR necessari. **Risultato atteso** Le guide IT/EN spiegano il comportamento ottenuto e il controllo della documentazione passa.
8. **Preparazione della PR.** Confronta con il commit di configurazione, compila la checklist e includi prove su test, copertura, contratto e migrazioni. Apri una PR per la revisione umana se autorizzato nel repository temporaneo. **Risultato atteso** Il diff rispetta l'ordine registrato e la PR elenca ciò che resta da fare.

```sh
pnpm run typecheck
pnpm run lint
pnpm run test
pnpm audit --prod --audit-level high
pnpm exec keel codegen --check
pnpm run db:migrate
pnpm run db:migrate --expect-no-pending
pnpm exec keel check all --base origin/main
```

Se il commit di configurazione è disponibile solo in locale, passa il suo SHA al posto di `origin/main`. La prova automatica corrisponde al job `Fresh consumer smoke` del framework. Questa checklist riguarda l'importazione e la sessione Agent in un account Replit reale.
