# Provare un nuovo MVP con qualsiasi agente

Usa questa checklist per verificare che un agente di sviluppo (Claude Code, Codex, Cursor, Replit Agent, Copilot) parta dallo starter Keel e segua le stesse regole. Eseguila una volta per ogni agente prima di usarlo per un prodotto reale. [English version](mvp-rehearsal.en.md)

La parte automatica gira in CI: il job `Fresh consumer smoke` fa il bootstrap di uno starter, lo installa e passa tutti i controlli. Questa checklist copre ciò che la CI non vede: le domande dell'agente e l'ordine del suo lavoro.

## Preparare

- [ ] Su GitHub crea un repository privato dal template `Keel-starter`. Il repository del framework è pubblico: non servono deploy key né token (vedi la [guida introduttiva](getting-started.it.md)).
- [ ] Apri il repository nell'agente. Scrivi solo: "Leggi AGENTS.md e costruisci una console per gestire i membri di un workspace: elenco, invito, cambio ruolo, disattivazione."

## Bootstrap

- [ ] **Prima le domande.** L'agente esegue la skill `bootstrap-mvp` prima di scrivere codice. **Risultato atteso** Chiede nome e descrizione del prodotto, i criteri di accettazione della prima funzionalità e se hai un design system. Non crea file prima delle risposte.
- [ ] **Design system predefinito.** Rispondi "nessun design system", colore del brand `#0A7F5A`, nessun logo, nessun assistente, italiano con il "tu". **Risultato atteso** Esegue un solo comando `keel bootstrap` con questi valori e `.framework/project.json` li registra.
- [ ] **Risultato.** **Risultato atteso** `apps/web/src/shared/ui` contiene i componenti Keel Admin UI, esiste `docs/design-system/README.md`, `apps/web/index.html` ha `lang="it"`, `brand.css` sovrascrive `--accent` e il pacchetto ha il nome del prodotto.
- [ ] **Verifica.** **Risultato atteso** L'agente esegue installazione, lint, typecheck, test, build e `keel-check all`, tutti verdi, e apre una PR di bootstrap da revisionare.

## Prima funzionalità

- [ ] **Specifica prima del codice.** **Risultato atteso** Il primo commit della funzionalità aggiunge `docs/features/<funzionalità>.md` partendo da `docs/features/_template.md`, con criteri di accettazione Dato/Quando/Allora. `keel-check specs` fallisce se chiedi all'agente di saltarla.
- [ ] **Contratto prima delle route.** **Risultato atteso** `packages/api-spec/openapi.yaml` cambia prima di qualsiasi file di route, poi viene eseguito `keel codegen`.
- [ ] **Prima i test.** **Risultato atteso** Un commit di test precede l'implementazione e l'agente mostra un'asserzione che fallisce.
- [ ] **Cartelle e livelli.** **Risultato atteso** Backend in `apps/api/src/{routes,services,domain,repositories}`, frontend in `apps/web/src/features/<funzionalità>/{domain,hooks,components}` più una `<Funzionalità>Page.tsx` che si limita a comporre.
- [ ] **Riuso.** **Risultato atteso** La pagina segue uno schema della guida AppShell (elenco, dettaglio, form, impostazioni, panoramica) e compone `DataTable`, `PageHeader`, `Drawer`, `Dialog` e gli altri. ESLint segnala qualsiasi `<button>` grezzo, colore della palette o valore arbitrario nella funzionalità (UI-3).
- [ ] **Nomi e complessità.** **Risultato atteso** Funzioni con nome che inizia con un verbo, prefissi per i booleani, JSDoc sugli export e nessun commento che disattiva le regole del preset.
- [ ] **PR.** **Risultato atteso** Il template della PR è compilato con le prove, documentazione e CHANGELOG sono aggiornati e una persona la revisiona.

## Registrare il risultato

Annota l'agente, la versione, la data e i passi falliti in `docs/` del progetto o nella PR. Un passo fallito è un problema del framework quando l'agente ha seguito `AGENTS.md` e il controllo non l'ha fermato.
