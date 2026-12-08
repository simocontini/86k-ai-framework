# StatusBadge

Pillola che dice lo stato di una riga con pallino + parola, mai solo col colore.

- Mappa gli stati del dominio su cinque toni e tienila coerente in tutto il prodotto: **success** (Attivo, Pubblicato, Pagato), **warning** (Invito inviato, In revisione, In scadenza), **info** (In corso, Programmato), **danger** (Errore, Rifiutato, Scaduto), **neutral** (Bozza, Sospeso, Archiviato).
- **Dato mancante** (`k-badge--missing`, senza pallino, 22px): "Da assegnare", "Da completare". Solo quando il dato mancante blocca un'operazione; altrimenti scrivi "—".
- Una o due parole, sentence case. Il testo usa `*-text` su `*-bg` (≥4.5:1 in entrambi i temi).
- Non è un pulsante: se lo stato si cambia, usa un menu nella riga o nel dettaglio.

**Il consumatore fornisce**: `tone` (`success | warning | info | danger | neutral | missing`), `children` (la parola).
