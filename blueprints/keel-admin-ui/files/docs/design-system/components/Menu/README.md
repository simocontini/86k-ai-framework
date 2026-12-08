# Menu

Elenco di azioni che si apre da un IconButton "…" (azioni di riga) o da un Button con chevron (azioni di pagina). Superficie `surface`, bordo `border`, `radius-lg`, `shadow-popover`, `z-menu`.

- Voci 34px con icona Lucide 15px in `text-muted`, verbo all'inizio ("Modifica utente", "Reinvia invito"), scorciatoia opzionale a destra.
- Raggruppa con separatori; etichette di gruppo in `label` solo se i gruppi sono più di due.
- Le voci distruttive stanno **in fondo**, dopo un separatore, in `danger`; aprono un Dialog di conferma, non agiscono subito.
- Le voci non permesse si nascondono se l'utente non potrà mai usarle; si disattivano (con motivo nel tooltip) se dipendono dallo stato.
- `role="menu"` / `menuitem`, frecce su/giù, Esc chiude e riporta il focus sul pulsante.

**Il consumatore fornisce**: `trigger`, `items` (`{ label, icon?, shortcut?, tone?: 'danger', disabled?, onSelect }[]` con separatori).
