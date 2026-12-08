# DescriptionList

Coppie etichetta–valore per la pagina o il drawer di dettaglio di un record, dentro una Card con `section-title`. Etichetta in `text-muted` a sinistra (140–200px), valore in `ink` a destra, divisori `border-subtle`.

- ID e codici in mono con IconButton "Copia"; stati con StatusBadge; date in formato locale (`12/11/2026, 14:32`).
- Valore assente: "—"; se blocca un'operazione, badge `missing` + link per completarlo.
- La modifica avviene nel Drawer o inline per un singolo campo (senza spostare il layout), mai tramite un'altra pagina.
- Sotto i 600px etichetta sopra il valore.

**Il consumatore fornisce**: `title`, `items` (`{ label, value: ReactNode }[]`), `actions?` (es. "Modifica").
