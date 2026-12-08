/**
 * Tenant-scoped data access for Notes (ARC-2, DB-7). The in-memory adapter supports local demos and tests.
 */
import type { Note } from "../domain/note.d.ts";

/** Persistence operations scoped by the tenant and, for individual notes, the note ID. */
export interface NoteRepository {
  list(tenantId: string, afterId: string, limit: number): Promise<Note[]>;
  find(tenantId: string, noteId: string): Promise<Note | null>;
  /** Returns null when the ID is already in use for this tenant. */
  insert(note: Note): Promise<Note | null>;
  update(tenantId: string, noteId: string, title: string): Promise<Note | null>;
  delete(tenantId: string, noteId: string): Promise<boolean>;
}

/**
 * Creates an in-memory repository with an optional set of initial notes.
 * Stored snapshots are immutable so callers can safely share a returned note.
 */
export function createInMemoryNoteRepository(seed: readonly Note[] = []): NoteRepository {
  const notesByTenantId = new Map<string, Map<string, Note>>();

  function getOrCreateTenantNotes(tenantId: string): Map<string, Note> {
    const storedNotes = notesByTenantId.get(tenantId);
    if (storedNotes) return storedNotes;
    const tenantNotes = new Map<string, Note>();
    notesByTenantId.set(tenantId, tenantNotes);
    return tenantNotes;
  }

  for (const note of seed) getOrCreateTenantNotes(note.tenantId).set(note.id, Object.freeze({ ...note }));

  return {
    async list(tenantId, afterId, limit) {
      const notes = notesByTenantId.get(tenantId);
      if (!notes) return [];
      const ids = [...notes.keys()].filter((id) => id > afterId).sort().slice(0, limit);
      return ids.flatMap((id) => notes.get(id) ?? []);
    },
    async find(tenantId, noteId) {
      return notesByTenantId.get(tenantId)?.get(noteId) ?? null;
    },
    async insert(note) {
      const tenantNotes = getOrCreateTenantNotes(note.tenantId);
      if (tenantNotes.has(note.id)) return null;
      const stored = Object.freeze({ ...note });
      tenantNotes.set(stored.id, stored);
      return stored;
    },
    async update(tenantId, noteId, title) {
      const tenantNotes = notesByTenantId.get(tenantId);
      if (!tenantNotes?.has(noteId)) return null;
      const updated = Object.freeze({ id: noteId, tenantId, title });
      tenantNotes.set(noteId, updated);
      return updated;
    },
    async delete(tenantId, noteId) {
      return notesByTenantId.get(tenantId)?.delete(noteId) ?? false;
    },
  };
}
