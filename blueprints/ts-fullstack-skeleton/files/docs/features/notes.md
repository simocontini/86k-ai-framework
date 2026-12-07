# Notes reference feature

[Italiano](notes.it.md)

A note has an `id`, a `tenantId`, and a title. The shared `notes-domain` package trims surrounding whitespace and rejects a blank title. The service uses the rule when saving a note and the web view uses it to prepare list rows.

| Layer | File | Rules |
|---|---|---|
| Contract | `packages/api-spec/openapi.yaml` | API-1 |
| Migration | `packages/db/migrations/0001_create_notes.sql` | DB-1, DB-5, DB-7 |
| Shared title rule | `packages/notes-domain/src/domain/note-title.ts` | ARC-1 |
| API domain | `apps/api/src/domain/note.ts`, `access.ts` | ARC-1, ARC-9, SEC-2 |
| Repository | `apps/api/src/repositories/note-repository.ts` | ARC-2, DB-7 |
| Service | `apps/api/src/services/note-service.ts` | ARC-4 |
| Routes | `apps/api/src/routes/notes.ts` | ARC-3, API-4 |
| Web view | `apps/web/src/features/notes/domain/note-view.ts` | ARC-1 |
| Web hook | `apps/web/src/features/notes/hooks/useNotes.ts` | ARC-5 |
| Web component | `apps/web/src/features/notes/components/NoteList.tsx` | ARC-5 |
| Web page | `apps/web/src/features/notes/NotesPage.tsx` | ARC-6, ARC-7 |

## Operations and permissions

The collection path is `/api/tenants/{tenantId}/notes`. Append `/{noteId}` to address a single note. Each role is restricted to the session's listed tenants.

| Method | Operation | Roles |
|---|---|---|
| `GET` collection | List notes | Viewer, editor, admin |
| `GET` item | Read one note | Viewer, editor, admin |
| `POST` collection | Create a note | Editor, admin |
| `PUT` item | Replace the note title | Editor, admin |
| `DELETE` item | Delete a note | Admin |

The service checks tenant membership and role before using the repository. The repository looks up individual notes by tenant and ID, which allows the same ID in different tenants. The web page lists the notes of the selected tenant.

## Demo and tests

Pass the in-memory repository and an ID generator to `createNoteService`. Then pass that service to `createNoteRoutes` to exercise the handlers with typed requests. The SQL migration shows how to persist the same data in PostgreSQL.

Run `pnpm test` for the shared domain rule, frontend transformations, authorization, service operations, and route responses. The service and route tests exercise the real in-memory repository.
