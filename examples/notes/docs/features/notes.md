# Notes reference feature

[Italiano](notes.it.md)

A note has an `id`, a `tenantId`, and a title. The `domain-shared` package trims surrounding whitespace and rejects a blank title. The service uses the rule when saving a note and the web view uses it to prepare list rows.

| Layer | File | Rules |
|---|---|---|
| Contract | `packages/api-spec/openapi.yaml` | API-1 |
| Generated contracts | `packages/contracts/src/generated/` | API-2 |
| Migration | `packages/db/migrations/0001_create_notes.sql` | DB-1, DB-5, DB-7 |
| Shared title rule | `packages/domain-shared/src/domain/note-title.ts` | ARC-1 |
| API domain | `apps/api/src/domain/note.ts`, `access.ts` | ARC-1, ARC-9, SEC-2 |
| Repository | `apps/api/src/repositories/note-repository.ts` | ARC-2, DB-7 |
| Service | `apps/api/src/services/note-service.ts` | ARC-4 |
| Routes | `apps/api/src/routes/notes.ts` | ARC-3, API-4 |
| Session middleware | `apps/api/src/middleware/session.ts` | SEC-2 |
| Web view | `apps/web/src/features/notes/domain/note-view.ts` | ARC-1 |
| Web hook | `apps/web/src/features/notes/hooks/useNotes.ts` | ARC-5 |
| Web component | `apps/web/src/features/notes/components/NoteList.tsx` | ARC-5 |
| Web page | `apps/web/src/features/notes/NotesPage.tsx` | ARC-6, ARC-7 |

## Acceptance criteria

- Given a title with surrounding spaces, when a note is saved, then the stored title is trimmed.
- Given a blank title, when an editor creates a note, then the API answers 400 with a field error.
- Given a viewer of the tenant, when they list notes, then they see only that tenant's notes.
- Given a viewer, when they try to create a note, then the API answers 403.
- Given a note ID that does not exist in the tenant, when it is read, then the API answers 404.
- Given more notes than one page, when the user selects "Load more notes", then the next page is requested.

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

## HTTP adapter and tests

Pass the in-memory repository and an ID generator to `createNoteService`.
Pass that service and `findSessionByTokenHash` to `createNotesHttpHandler`
to handle Web `Request` objects. Your application supplies the session store
and mounts the handler on the notes paths.

Issue an opaque session token with 32 random bytes encoded as unpadded base64url.
Store only its SHA-256 digest and set the `__Host-session` cookie with
`Secure`, `HttpOnly`, `SameSite`, and `Path=/`. Omit the `Domain` attribute.
The lookup returns the server-side user, expiry in epoch milliseconds, and
revocation state. The adapter verifies the session, tenant and role before
passing a validated title DTO to the service.

Run `pnpm test` for the HTTP boundary, service, view and shared domain tests.
They cover missing or expired sessions, role and tenant isolation, and
invalid request and response data. `pnpm run codegen --check` validates the
OpenAPI examples and checks that the generated validators are current.
