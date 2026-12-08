# Checkbox

Casella di spunta e radio per scelte che si confermano con un pulsante (form, filtri, selezione righe). Spuntata = fondo `action-primary` con segno `on-primary`; a riposo bordo `border-input`.

- Etichetta cliccabile a destra, in `ui`; una riga d'aiuto opzionale sotto in `small` `text-muted`.
- Gruppi in `<fieldset>` con `<legend>`. Radio per 2–5 scelte esclusive sempre visibili; oltre, un select.
- Stato **indeterminato** solo per "Seleziona tutti" quando una parte delle righe è spuntata.
- Per impostazioni che hanno effetto subito usa Switch.

**Il consumatore fornisce**: `label`, `checked`, `indeterminate?`, `onChange`, `help?`, `disabled?`; per i radio `name`, `value`, `options`.
