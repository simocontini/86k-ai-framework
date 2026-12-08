# Topbar

La fascia alta della shell, alta `topbar-height`, sullo **stesso fondo della sidebar** (`shell-bg`), senza bordo inferiore: la separazione la dà il pannello contenuti arrotondato.

- Da sinistra: "Comprimi menu", marchio del prodotto (logo, oppure segno + nome in `wordmark` su `shell-text-strong`); ricerca globale ⌘K centrata (max 460px) che apre una palette di comandi; poi a destra: "Chiedi all'assistente" (solo se esiste), guida, notifiche con pallino `accent` se non lette, separatore, pulsante profilo (avatar, nome, chevron) che apre il ProfileMenu.
- Pulsanti icona `k-shell-btn` (36px) con `aria-label` e tooltip. Il conteggio delle notifiche va nell'`aria-label` ("Notifiche, 3 non lette").
- Niente azioni di pagina nella topbar: stanno nella PageHeader.
- Sotto i 600px la ricerca diventa un IconButton e il nome utente sparisce.

**Il consumatore fornisce**: `brand` (logo o nome), `onToggleSidebar`, `search` (apertura palette), `actions` (slot), `user` (`{ name, initials }`), `unreadCount`.
