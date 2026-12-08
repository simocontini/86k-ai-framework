# BulkActionBar

Compare al posto della toolbar della DataTable quando si spunta almeno una riga; sparisce con "Deseleziona" o dopo l'azione.

- Fondo `bulk-bg`, testo `bulk-text`, angoli superiori della card, stessa altezza della toolbar. A sinistra: conteggio su pillola `accent-bright` + "utenti selezionati" + "Deseleziona". A destra: le azioni della pagina, separatore, **Elimina** in `danger-on-dark`.
- Con più righe "Modifica" diventa "Modifica in blocco".
- **Elimina non agisce subito**: la barra diventa una conferma che nomina l'oggetto ("Eliminare 2 utenti?"), dice che non si può annullare e offre "Annulla" e il pulsante `danger-solid` "Elimina 2 utenti". Con una sola riga usa il nome ("Eliminare Anna Neri?").
- Dopo l'azione: Toast con esito e, dove possibile, "Annulla".
- `role="toolbar"` con `aria-label`; il conteggio è annunciato (`aria-live="polite"`).

**Il consumatore fornisce**: `count`, `noun` (`{ one, many }`), `actions` (`{ label, icon, onClick }[]`), `onClear`, `onDelete` (riceve la conferma).
