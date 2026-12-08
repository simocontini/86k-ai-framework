# FormField

Etichetta visibile + controllo + testo d'aiuto o errore: l'unità di ogni form. L'etichetta sta **sopra** il campo, in `ui-strong`; i facoltativi lo dicono ("(facoltativo)"), gli obbligatori no.

- Controlli: input, select, textarea, alti `control-md`, bordo `border-input` (≥3:1), `radius-sm`, focus con anello `focus-ring`. Codici e ID in `k-input--mono`.
- Il segnaposto mostra solo un formato d'esempio ("nome@esempio.it"), mai l'etichetta.
- **Validazione**: all'uscita dal campo (blur), non mentre si scrive; l'errore sparisce appena il valore torna valido. Errore sotto il campo in `danger` con icona, bordo `danger`, `aria-invalid="true"` e `aria-describedby` sull'errore. Il testo dice cosa fare ("Inserisci un'email nel formato nome@esempio.it"), mai di chi è la colpa.
- Al submit con errori: focus sul primo campo errato e Banner `danger` in cima solo se gli errori sono più di uno o vengono dal server.
- Layout: una colonna, larghezza max `form-max`; due campi affiancati solo se sono una coppia naturale (nome/cognome). Sezioni separate da `border-subtle` con `section-title`. Azioni in basso a destra: primario + "Annulla".
- Valori predefiniti sensati e bozza conservata se l'utente esce.

**Il consumatore fornisce**: `label`, `name`, `type` o `options`, `value`, `onChange`, `onBlur`, `help?`, `error?`, `optional?`, `disabled?`.
