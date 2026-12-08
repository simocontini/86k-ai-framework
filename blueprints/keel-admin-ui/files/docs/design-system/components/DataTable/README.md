# DataTable

La vista predefinita di ogni elenco (utenti, organizzazioni, ordini, log…). Card `surface` con bordo `border` e `radius-lg`, nessuna ombra. Pensata per 100+ righe.

- **Toolbar** (61px): filtri rapidi (SegmentedControl con conteggi) a sinistra; SearchField, "Filtri" e scelta colonne a destra. Con righe selezionate la toolbar è sostituita dalla BulkActionBar alla stessa altezza (nessuno spostamento).
- **Intestazioni**: sentence case, `small` 500 in `text-muted` su `surface-subtle`. Ogni colonna ordinabile è un pulsante con doppia freccia (`text-disabled`) che apre il SortMenu; la colonna ordinata mostra la freccia singola in `accent` e ha `aria-sort`. Prima colonna: "Seleziona tutti" (righe visibili). Ultima: IconButton "Altre azioni per <nome>".
- **Righe**: padding verticale 14px (8px con `k-table--compact`), divisori `border-subtle`, hover `surface-subtle`, selezionata `row-selected`. Prima cella: avatar + nome (link al dettaglio) + metadato. ID, codici, importi e date in mono; numeri allineati a destra.
- **Valori mancanti**: "—" in `text-muted`, o badge `missing` se bloccano un'operazione. In ordinamento vanno sempre in fondo.
- **Piede** su `surface-subtle`: "24 di 128 utenti" e Pagination.
- **Caricamento**: righe Skeleton (5) dopo 300ms; mai spinner a tutta tabella. **Zero risultati**: EmptyState dentro la card.
- Sotto i 1280px il corpo scorre in orizzontale nel suo box; la prima colonna può restare fissa.
- Ordinamento, filtri, ricerca e pagina vivono nell'URL e si risolvono lato server.

**Il consumatore fornisce**: `columns` (`{ id, header, sortable?, align?, render }[]`), `rows`, `rowId`, `sort` + `onSortChange`, `selection` + `onSelectionChange`, `filters` (slot), `rowActions(row)`, `loading`, `empty` (slot), `pagination`.
