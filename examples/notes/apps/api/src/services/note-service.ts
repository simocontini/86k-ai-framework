/**
 * Notes use cases (ARC-4). See docs/features/notes.md for the tenant and role rules.
 */
import { normalizeNoteTitle } from "../../../../packages/domain-shared/src/domain/note-title.ts";
import { canAccessNotes, type NoteAction, type SessionUser } from "../domain/access.ts";
import { DomainError } from "../domain/errors.ts";
import type { Note } from "../domain/note.d.ts";
import type { NoteRepository } from "../repositories/note-repository.ts";

/** The writable fields of a note. */
export interface NoteInput {
  title: string;
}

/** Notes use cases for an authenticated session and a selected tenant. */
export interface NoteService {
  listNotes(user: SessionUser, tenantId: string, page: { afterId: string; limit: number }): Promise<Note[]>;
  getNote(user: SessionUser, tenantId: string, noteId: string): Promise<Note>;
  createNote(user: SessionUser, tenantId: string, input: NoteInput): Promise<Note>;
  updateNote(user: SessionUser, tenantId: string, noteId: string, input: NoteInput): Promise<Note>;
  deleteNote(user: SessionUser, tenantId: string, noteId: string): Promise<void>;
}

function assertNoteAccess(user: SessionUser, tenantId: string, action: NoteAction): void {
  if (!canAccessNotes(user, tenantId, action)) throw new DomainError("forbidden", "You cannot access these notes");
}

function requireTitle(input: NoteInput): string {
  const title = normalizeNoteTitle(input.title);
  if (title === null) throw new DomainError("validation_failed", "Invalid note", [{ path: "title", message: "Enter a title" }]);
  return title;
}

function requireNote(note: Note | null): Note {
  if (note === null) throw new DomainError("not_found", "Note not found");
  return note;
}

/** Builds the use cases with an injected data store and ID generator. */
export function createNoteService(dependencies: { repository: NoteRepository; generateId: () => string }): NoteService {
  const { repository, generateId } = dependencies;
  return {
    async listNotes(user, tenantId, page) {
      assertNoteAccess(user, tenantId, "read");
      return repository.list(tenantId, page.afterId, page.limit + 1);
    },
    async getNote(user, tenantId, noteId) {
      assertNoteAccess(user, tenantId, "read");
      return requireNote(await repository.find(tenantId, noteId));
    },
    async createNote(user, tenantId, input) {
      assertNoteAccess(user, tenantId, "write");
      const title = requireTitle(input);
      const note = await repository.insert({ id: generateId(), tenantId, title });
      if (note === null) throw new DomainError("conflict", "A note with that ID already exists");
      return note;
    },
    async updateNote(user, tenantId, noteId, input) {
      assertNoteAccess(user, tenantId, "write");
      return requireNote(await repository.update(tenantId, noteId, requireTitle(input)));
    },
    async deleteNote(user, tenantId, noteId) {
      assertNoteAccess(user, tenantId, "delete");
      if (!(await repository.delete(tenantId, noteId))) throw new DomainError("not_found", "Note not found");
    },
  };
}
