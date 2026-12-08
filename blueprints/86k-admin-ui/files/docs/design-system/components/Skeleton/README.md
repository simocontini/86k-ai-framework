# Skeleton

Segnaposto grigi (`surface-sunken` con riflesso `surface-muted`) che anticipano la forma del contenuto mentre carica.

- Scegli il loader in base alla durata: sotto 300ms niente; fino a 1s spinner inline nel pulsante o nel campo; oltre, Skeleton con la forma reale (righe di tabella, card, KPI).
- Tabelle: 5 righe skeleton con avatar tondo e 2–3 barre; toolbar e intestazioni restano vere.
- Mai per contenuti già in cache: mostra i dati vecchi e aggiorna in silenzio.
- Con `prefers-reduced-motion` il riflesso si ferma (resta il grigio).
- Contenitore con `aria-busy="true"`; lo skeleton è `aria-hidden`.

**Il consumatore fornisce**: `shape` (`line | circle | block`), `width`, `height`; per le tabelle `rows`.
