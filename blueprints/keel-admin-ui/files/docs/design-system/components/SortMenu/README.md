# SortMenu

Si apre cliccando la doppia freccia di un'intestazione di colonna; si ancora sotto l'intestazione (a destra per le colonne numeriche).

- Etichetta "Ordina per <colonna>", poi **Crescente** e **Decrescente** con il verso a destra: "Dalla A alla Z" / "Dalla Z alla A" per i testi, "Dal più basso al più alto" / "Dal più alto al più basso" per i numeri, "Dal più vecchio al più recente" / "Dal più recente al più vecchio" per le date. L'opzione in uso ha fondo `surface-muted` e la spunta.
- Separatore, poi **Cancella ordinamento** (disattivato se la colonna non è ordinata). Facoltativo: "Nascondi colonna".
- Un solo ordinamento attivo per tabella. Scegliere un'opzione chiude il menu e riporta il focus sull'intestazione.
- `role="menu"` con `menuitemradio`; Esc chiude.

**Il consumatore fornisce**: `column` (`{ label, kind: 'text' | 'number' | 'date' }`), `direction` (`'asc' | 'desc' | null`), `onChange`.
