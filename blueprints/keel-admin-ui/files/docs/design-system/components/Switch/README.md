# Switch

Interruttore per un'impostazione che ha effetto **subito**, senza pulsante "Salva" ("Notifiche email", "Autenticazione a due fattori"). Acceso = `action-primary`, spento = `border-input`.

- Sta a destra di una riga d'impostazione (`k-setting`): titolo in `ui-strong` e descrizione in `small` a sinistra.
- `role="switch"` (o `<input type="checkbox" role="switch">`) con etichetta; dopo il cambio, Toast di conferma solo se l'effetto non è visibile in pagina.
- Se l'azione è rischiosa o costosa, non usare lo switch: Button + Dialog di conferma.

**Il consumatore fornisce**: `label`, `description?`, `checked`, `onChange`, `disabled?`.
