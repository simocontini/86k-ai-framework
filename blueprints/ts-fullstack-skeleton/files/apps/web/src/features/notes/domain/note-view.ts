/**
 * Pure transformation of Notes API data into display rows (ARC-1).
 */
import { normalizeNoteTitle } from "../../../../../../packages/notes-domain/src/domain/note-title.ts";

/** A note returned by the Notes API. */
export interface NoteDto {
  id: string;
  tenantId: string;
  title: string;
}

/** A note title and its identity for the list component. */
export interface NoteRow {
  id: string;
  title: string;
}

/** Maps notes to display rows sorted by title. */
export function toNoteRows(notes: readonly NoteDto[]): NoteRow[] {
  return notes
    .map((note) => ({ id: note.id, title: normalizeNoteTitle(note.title) ?? "Untitled note" }))
    .sort((left, right) => left.title.localeCompare(right.title));
}
