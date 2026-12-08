/**
 * Pure transformation of Notes API data into display rows (ARC-1).
 */
import type { Note } from "../../../../../../packages/contracts/src/generated/notes-contract.mjs";
import { normalizeNoteTitle } from "../../../../../../packages/domain-shared/src/domain/note-title.ts";

/** A note returned by the Notes API. */
export type NoteDto = Note;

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
