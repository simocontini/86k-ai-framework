# Funzionalità di riferimento Note

[English](notes.md)

Una nota ha un `id`, un `tenantId` e un titolo. Il pacchetto `domain-shared` rimuove gli spazi bianchi iniziali e finali e rifiuta i titoli vuoti. Il servizio applica la regola al salvataggio e il frontend la usa per preparare le righe dell'elenco.

| Livello | File | Regole |
|---|---|---|
| Contratto | `packages/api-spec/openapi.yaml` | API-1 |
| Contratti generati | `packages/contracts/src/generated/` | API-2 |
| Migrazione | `packages/db/migrations/0001_create_notes.sql` | DB-1, DB-5, DB-7 |
| Regola condivisa per i titoli | `packages/domain-shared/src/domain/note-title.ts` | ARC-1 |
| Dominio API | `apps/api/src/domain/note.ts`, `access.ts` | ARC-1, ARC-9, SEC-2 |
| Repository | `apps/api/src/repositories/note-repository.ts` | ARC-2, DB-7 |
| Servizio | `apps/api/src/services/note-service.ts` | ARC-4 |
| Route | `apps/api/src/routes/notes.ts` | ARC-3, API-4 |
| Middleware di sessione | `apps/api/src/middleware/session.ts` | SEC-2 |
| Trasformazione frontend | `apps/web/src/features/notes/domain/note-view.ts` | ARC-1 |
| Hook | `apps/web/src/features/notes/hooks/useNotes.ts` | ARC-5 |
| Componente | `apps/web/src/features/notes/components/NoteList.tsx` | ARC-5 |
| Pagina | `apps/web/src/features/notes/NotesPage.tsx` | ARC-6, ARC-7 |

## Criteri di accettazione

- Dato un titolo con spazi iniziali o finali, quando la nota viene salvata, allora il titolo salvato è senza spazi.
- Dato un titolo vuoto, quando un editor crea una nota, allora l'API risponde 400 con un errore sul campo.
- Dato un lettore del tenant, quando elenca le note, allora vede solo le note di quel tenant.
- Dato un lettore, quando prova a creare una nota, allora l'API risponde 403.
- Dato un ID di nota che non esiste nel tenant, quando viene letto, allora l'API risponde 404.
- Date più note di una pagina, quando l'utente sceglie "Load more notes", allora viene richiesta la pagina successiva.

## Operazioni e permessi

Il percorso della collezione è `/api/tenants/{tenantId}/notes`. Aggiungi `/{noteId}` per accedere a una singola nota. Ogni ruolo può operare solo nei tenant elencati nella sessione.

| Metodo | Operazione | Ruoli |
|---|---|---|
| `GET` collezione | Elenca le note | Viewer, editor, admin |
| `GET` risorsa | Legge una nota | Viewer, editor, admin |
| `POST` collezione | Crea una nota | Editor, admin |
| `PUT` risorsa | Sostituisce il titolo di una nota | Editor, admin |
| `DELETE` risorsa | Elimina una nota | Admin |

Il servizio verifica l'accesso al tenant e il ruolo prima di usare il repository. Il repository cerca una singola nota per tenant e ID, così tenant diversi possono usare lo stesso ID. La pagina web mostra l'elenco delle note per il tenant selezionato.

## Adattatore HTTP e test

Passa il repository in memoria e un generatore di ID a `createNoteService`.
Passa il servizio e `findSessionByTokenHash` a `createNotesHttpHandler` per
gestire oggetti Web `Request`. L'applicazione fornisce lo store delle sessioni
e collega il gestore ai percorsi delle note.

Genera un token di sessione opaco da 32 byte casuali, codificati in base64url
senza padding. Salva solo il digest SHA-256 e imposta il cookie `__Host-session`
con `Secure`, `HttpOnly`, `SameSite` e `Path=/`. Ometti l'attributo `Domain`.
La ricerca restituisce l'utente lato server, la scadenza in millisecondi
dall'epoca Unix e lo stato di revoca. L'adattatore verifica sessione, tenant e
ruolo prima di passare al servizio un DTO validato che contiene il titolo.

Esegui `pnpm test` per verificare il confine HTTP, il servizio, le trasformazioni
del frontend e la regola di dominio condivisa. I test coprono sessione assente
o scaduta, isolamento per ruolo e tenant e dati di richiesta o risposta
invalidi. `pnpm run codegen --check` valida gli esempi OpenAPI e verifica che
i validatori generati siano aggiornati.
