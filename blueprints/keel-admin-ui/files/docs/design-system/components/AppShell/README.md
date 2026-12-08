# AppShell

La composizione di una pagina d'amministrazione: shell (Topbar + Sidebar sullo stesso `shell-bg`) e pannello contenuti `surface` con bordo `panel-border` e `radius-xl`, staccato di `space-3` da destra e dal basso. Dentro, contenuto largo al massimo `content-max`, padding `space-8` (`space-10` in basso), blocchi separati da `space-5`.

Ogni nuova schermata sceglie **uno** di questi schemi prima di essere costruita:

- **Elenco** (questo esempio): PageHeader · KpiStrip (facoltativa) · AssistantInsight o Banner (facoltativo) · DataTable.
- **Dettaglio**: PageHeader con breadcrumb e StatusBadge · Tabs · Card con DescriptionList; modifica in Drawer.
- **Form / creazione**: PageHeader con breadcrumb · form a una colonna (`form-max`) a sezioni · azioni in fondo.
- **Impostazioni**: PageHeader · Tabs o navigazione secondaria a sinistra · righe `k-setting` con Switch e form brevi.
- **Panoramica (dashboard)**: PageHeader · KpiStrip · griglia di Card (2–3 colonne) con grafici ed elenchi brevi che portano alle pagine elenco.

Il tema scelto (attributo `data-theme` su `<html>`) cambia shell e contenuti insieme. Sotto i 600px la sidebar va sopra il contenuto e le toolbar vanno a capo; tra 600 e 1280px la sidebar si può comprimere.

**Il consumatore fornisce**: `topbar`, `sidebar`, `children` (contenuto della pagina).
