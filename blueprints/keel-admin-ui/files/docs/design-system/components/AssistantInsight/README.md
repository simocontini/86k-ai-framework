# AssistantInsight

Il modo in cui un assistente IA del prodotto segnala qualcosa nella pagina: cosa ha trovato, perché conta, cosa fare. Fondo `accent-soft`, bordo `accent-border`, icona `sparkles` in `on-accent` su quadrato `accent`.

- **Eyebrow** "Suggerimento" in `accent-text`. **Titolo**: il fatto ("Ho trovato 3 utenti senza ruolo"). **Testo**: dettagli concreti con nomi e conseguenze. **Azioni**: "Più tardi" (ghost, nasconde per la sessione) e una sola azione proposta (`k-btn--accent`).
- Al massimo uno per pagina, sotto la KpiStrip e sopra la tabella. Solo da dati reali e verificabili: se l'assistente non è sicuro, non mostra il blocco.
- L'accent dentro questo blocco segnala che il contenuto è generato: non usarlo per avvisi di sistema (quelli sono Banner).
- Le azioni dell'assistente non sono mai distruttive e mai automatiche: aprono un Drawer o un Dialog di conferma con l'anteprima delle modifiche.
- Se il prodotto non ha un assistente, questo componente non esiste.

**Il consumatore fornisce**: `title`, `children` (dettagli), `action` (`{ label, onClick }`), `onDismiss`.
