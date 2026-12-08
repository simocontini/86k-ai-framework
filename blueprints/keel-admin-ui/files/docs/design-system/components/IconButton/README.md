# IconButton

Pulsante solo icona per azioni secondarie ricorrenti (altre azioni di riga, scelta colonne, paginazione, chiudi). Sempre con `aria-label` che dice l'azione e l'oggetto ("Altre azioni per Anna Neri") e un Tooltip con la stessa frase (più la scorciatoia, se c'è).

- `control-md` (36px) in topbar, toolbar e intestazioni di dialog/drawer; `control-sm` (32px, `k-icon-btn--sm`, `radius-xs`) nelle righe di tabella e nella paginazione.
- Variante con bordo (`k-icon-btn--outline`) quando sta accanto a input e pulsanti secondari.
- Icona Lucide 15–17px, tratto 1.75, colore ereditato.
- Se l'azione è importante o rara, usa un Button con etichetta: l'icona da sola funziona solo per azioni riconoscibili.

**Il consumatore fornisce**: `icon`, `label` (obbligatoria, diventa `aria-label` e tooltip), `size`, `variant`, `onClick`, `disabled`.
