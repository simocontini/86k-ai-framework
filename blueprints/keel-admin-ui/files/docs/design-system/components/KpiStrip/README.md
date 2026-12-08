# KpiStrip

Una striscia unica (`surface-subtle`, bordo `border`, `radius-lg`) con 3–4 numeri che riassumono la pagina. Ogni cella: etichetta `small` in `text-muted`, valore `kpi` in mono, nota, variazione o mini-barra.

- Solo numeri calcolati dai dati reali; nessuna stima o numero decorativo.
- Un valore che chiede attenzione va in `warning-text` ("Senza ruolo 3"), non in rosso. Le variazioni usano freccia + segno + colore (`success-text` / `danger`), mai il solo colore.
- Le celle vanno a capo sotto i 180px (griglia `auto-fit`). Per grafici usa una card dedicata, non la striscia.
- Se un KPI è cliccabile, applica il filtro corrispondente alla tabella.

**Il consumatore fornisce**: `items` (`{ label, value, of?, note?, delta?, tone? }[]`).
