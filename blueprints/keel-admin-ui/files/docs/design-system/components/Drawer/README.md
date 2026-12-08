# Drawer

Pannello che scorre da destra per **modificare o ispezionare un record** senza lasciare l'elenco. Larghezza `drawer-width` (480px), lato interno `radius-xl`, `shadow-overlay`, velo `overlay`.

- Intestazione: titolo (`heading`) con l'oggetto ("Modifica utente"), sottotitolo con il nome o l'ID, IconButton "Chiudi". Corpo scorrevole con FormField o DescriptionList. Piede fisso con "Annulla" e il primario ("Salva modifiche").
- Usalo per 3–12 campi. Per un singolo campo modifica inline; per flussi lunghi o a più passi usa una pagina.
- Chiudere con modifiche non salvate chiede conferma; Esc chiude; il focus va al primo campo e torna alla riga alla chiusura.
- Il drawer ha un URL (`?edit=usr_01HZY0C5`) così si può ricaricare e condividere.
- Sotto i 600px occupa tutta la larghezza.

**Il consumatore fornisce**: `open`, `title`, `subtitle?`, `children` (corpo), `footer` (azioni), `onClose`, `dirty?`.
