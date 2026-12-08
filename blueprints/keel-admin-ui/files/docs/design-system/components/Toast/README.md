# Toast

Conferma breve dell'esito di un'azione appena fatta, in basso a destra, sopra tutto (`z-toast`). Superficie `bulk-bg`, testo `bulk-text`, `radius-md`, `shadow-popover`.

- Dice cosa è successo con l'oggetto ("Utente eliminato", "2 inviti reinviati"). Offre "Annulla" quando l'azione è reversibile.
- Si chiude da solo dopo 5s (8s se ha un'azione); si ferma al passaggio del mouse o al focus; sempre chiudibile. Massimo 3 in pila.
- **Errori**: un toast d'errore solo per azioni in background; se l'errore riguarda la pagina usa Banner, se riguarda un campo usa FormField.
- Non annunciare cose visibili in pagina (la riga appena aggiunta si vede già).
- Contenitore `role="status"` `aria-live="polite"`; non ruba il focus. Entrata in `duration-base`, solo opacità con `prefers-reduced-motion`.

**Il consumatore fornisce**: `tone` (`success | danger | neutral`), `message`, `action?` (`{ label, onClick }`), `duration?`.
