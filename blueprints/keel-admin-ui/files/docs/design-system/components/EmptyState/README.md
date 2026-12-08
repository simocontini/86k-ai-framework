# EmptyState

Dentro la card della tabella (o al posto del contenuto) quando non c'è niente da mostrare: titolo che dice cosa è successo, una riga su cosa provare, un'azione che rimedia. Icona Lucide in un quadrato `surface-muted`, nessuna illustrazione.

- **Filtri o ricerca senza risultati**: "Nessun utente corrisponde ai filtri" + "Azzera filtri".
- **Primo utilizzo**: "Non hai ancora utenti" + una frase sul perché servono + l'azione che crea il primo ("Invita utente"); al massimo una secondaria ("Importa CSV").
- **Errore di caricamento**: non è uno stato vuoto. Usa un Banner `danger` con "Riprova".
- Padding verticale `space-12`, testo max 380px.

**Il consumatore fornisce**: `icon`, `title`, `description`, `actions` (1–2 Button).
