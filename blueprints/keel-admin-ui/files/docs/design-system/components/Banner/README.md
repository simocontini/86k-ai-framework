# Banner

Messaggio di sistema dentro la pagina, sopra il contenuto a cui si riferisce: info, successo, avviso, errore. Icona Lucide nel colore del tono, titolo `section-title`, testo in `ink`, azioni a destra.

- **danger**: errore di caricamento o di salvataggio ("Non riesco a caricare gli utenti" + "Riprova"), o riepilogo di più errori di un form. Ha bordo `danger-border`.
- **warning**: qualcosa da sistemare presto ("La chiave API scade tra 5 giorni" + "Rinnova chiave").
- **info**: contesto utile e non urgente. **success**: esito di un'operazione lunga che l'utente aspettava in pagina (per il resto usa Toast).
- Il testo non incolpa l'utente e dice sempre come recuperare. Mai codici d'errore crudi come testo principale: semmai in mono, in coda, per il supporto.
- Al massimo un banner per tono; chiudibile solo se informativo. `role="status"` (o `role="alert"` per gli errori).

**Il consumatore fornisce**: `tone`, `title`, `children` (testo), `actions?`, `onDismiss?`.
