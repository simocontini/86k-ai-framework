# Dialog

Finestra modale per **confermare** un'azione distruttiva o irreversibile, o per un form brevissimo (1–3 campi). Larghezza `dialog-width` (440px; 560px con un form), `radius-lg`, `shadow-overlay` sopra il velo `overlay`, `z-overlay`.

- Titolo come domanda che nomina l'oggetto ("Eliminare Anna Neri?"); testo con la conseguenza concreta e "L'operazione non si può annullare."; piede su `surface-subtle` con "Annulla" (secondario) e il pulsante che ripete l'azione ("Elimina utente", `danger-solid`).
- Per eliminazioni di risorse critiche (progetti, organizzazioni) chiedi di digitare il nome.
- Focus iniziale su "Annulla"; Tab resta dentro il dialog; Esc e clic sul velo chiudono (tranne durante il salvataggio); alla chiusura il focus torna a chi l'ha aperto.
- Per modificare un record usa Drawer; per form lunghi, una pagina.

**Il consumatore fornisce**: `open`, `title`, `description`, `confirmLabel`, `tone` (`danger | default`), `onConfirm`, `onCancel`, `loading?`, `children?` (campi).
