# Sidebar

Solo navigazione, larga `sidebar-width`, sullo stesso fondo della topbar. Non contiene il contesto di lavoro (vedi ContextSwitcher) né azioni.

- Voce: 34px, icona Lucide 16px, `ui`, `radius-sm`; conteggio opzionale in mono `shell-label`. **Attiva**: `shell-active-bg`, testo `shell-text-strong`, icona in `shell-accent`, `aria-current="page"`; nel tema chiaro anche `shadow-nav-active`.
- Gruppi con etichetta `label` in `shell-label`, sentence case; la prima voce (Panoramica) può stare senza gruppo. Massimo ~5 gruppi e ~15 voci: oltre, rivedi l'architettura dell'informazione.
- Ordine consigliato: Panoramica · entità principali del dominio · contenuti · Sistema (registro attività, chiavi API, impostazioni) in fondo.
- Le voci per cui l'utente non ha permesso non compaiono (il server rifiuta comunque).
- **Compressa** (`sidebar-collapsed`): solo icone con tooltip; lo stato si ricorda. Sotto i 600px la sidebar va sopra il contenuto o in un drawer.

**Il consumatore fornisce**: `groups` (`{ label?, items: { icon, label, href, count?, active? }[] }[]`), `collapsed`, `footer?`.
