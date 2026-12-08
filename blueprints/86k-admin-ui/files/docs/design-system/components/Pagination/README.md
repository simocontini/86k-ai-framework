# Pagination

Nel piede della DataTable: a sinistra "24 di 128 utenti", a destra righe per pagina (25 / 50 / 100), posizione in mono ("1 / 6") e frecce precedente/successiva (IconButton `control-sm`).

- Pagina e dimensione stanno nell'URL. Cambiare filtro o ricerca riporta alla pagina 1.
- Per log e flussi lunghi senza totale affidabile usa paginazione a cursore: solo frecce, niente "di N".
- Niente numeri di pagina cliccabili: per saltare lontano si filtra o si cerca.

**Il consumatore fornisce**: `page`, `pageSize`, `total?`, `hasNext`, `onPageChange`, `onPageSizeChange`, `noun`.
