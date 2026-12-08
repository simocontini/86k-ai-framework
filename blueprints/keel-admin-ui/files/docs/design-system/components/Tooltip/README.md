# Tooltip

Etichetta breve che compare al passaggio del mouse o al focus da tastiera, per pulsanti solo icona e valori troncati. Superficie `bulk-bg`, testo `bulk-text` 12.5px, `radius-xs`, `z-menu`.

- Una frase, niente link o pulsanti dentro (per quello usa un popover). Può mostrare la scorciatoia in `k-kbd`.
- Appare dopo 400ms, sparisce subito; Esc lo chiude. Collegato con `aria-describedby` (o è l'`aria-label` stesso per gli IconButton).
- Mai per informazioni indispensabili: se l'utente deve leggerle, mettile in pagina.

**Il consumatore fornisce**: `content`, `shortcut?`, `children` (l'elemento che lo apre), `side?`.
