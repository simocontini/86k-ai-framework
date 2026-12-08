# PageHeader

L'intestazione di ogni pagina dentro il pannello: breadcrumb (solo se la pagina è sotto un'altra), titolo `page-title` (un solo H1), una riga di descrizione in `text-secondary`, azioni allineate in basso a destra.

- Azioni: al massimo un primario (`k-btn`, `control-lg`) + uno o due secondari; il resto in un Menu "Altre azioni".
- Titolo = nome dell'elenco ("Utenti") o del record ("Anna Neri"); nelle pagine di dettaglio, StatusBadge accanto al titolo.
- Breadcrumb: `small`, separatore chevron `text-disabled`, ultima voce in `ink` con `aria-current="page"`; non ripete la sidebar per le pagine di primo livello.
- Distanza `space-5` dal blocco successivo (KPI, banner, tabella).

**Il consumatore fornisce**: `title`, `description?`, `breadcrumbs?` (`{ label, href }[]`), `status?`, `actions?`.
