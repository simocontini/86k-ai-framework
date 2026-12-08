# Button

Pulsante con etichetta che inizia con un verbo, in sentence case. **Primario** (`action-primary`, inchiostro) una sola volta per vista, per l'azione per cui esiste la pagina ("Nuovo utente"); **secondario** (bordo `border-control`) per le alternative ("Importa CSV"); **ghost** per azioni leggere ("Annulla", "Più tardi").

- **Accent** (`accent` pieno): solo l'azione proposta da un suggerimento dell'assistente o una conferma che deve spiccare dentro un blocco `accent-soft`. Mai come primario di pagina.
- **Assistente** (pillola `accent-soft`): solo il punto d'ingresso all'assistente ("Chiedi all'assistente"). Se il prodotto non ha un assistente, non usarlo.
- **Danger** (`danger-solid`): solo per *confermare* un'eliminazione, con l'oggetto nell'etichetta ("Elimina 2 utenti"). La voce che *avvia* l'eliminazione è ghost o voce di menu in `danger`.
- Altezze: `control-lg` (40px, `radius-md`) nell'intestazione di pagina; `control-md` (36px, `radius-sm`, classe `k-btn--sm`) in toolbar, card, form, dialog. Icona Lucide 16px a sinistra, mai a destra tranne il chevron dei menu.
- **In attesa**: `aria-busy="true"`, spinner al posto dell'icona, etichetta al gerundio ("Salvataggio…"); la larghezza non cambia.
- Disabilitato solo se l'azione è impossibile; se manca un dato, lascia il pulsante attivo e spiega l'errore al clic.
- Mai "OK", "Invia", "Procedi", "Sì". In inglese: "Create user", "Delete 2 users".

**Il consumatore fornisce**: `variant`, `size`, `children` (etichetta), `icon` opzionale, `loading`, `disabled`, `onClick` o `href` (allora è un `<a>`).
