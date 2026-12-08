# SearchField

Campo di ricerca della toolbar di tabella: lente, etichetta nascosta ma presente per gli screen reader, segnaposto che dice **su cosa** si cerca ("Nome, email o ID"). Larghezza 240–280px, filtra mentre si scrive (debounce 200ms) e mantiene la query nell'URL.

- Con una query attiva mostra un pulsante "Cancella ricerca" (IconButton `x`) dentro il campo.
- La ricerca globale della topbar (⌘K) è un altro componente: vedi Topbar.
- Zero risultati: EmptyState nella card con "Cancella ricerca".

**Il consumatore fornisce**: `label` (per screen reader), `placeholder`, `value`, `onChange`.
