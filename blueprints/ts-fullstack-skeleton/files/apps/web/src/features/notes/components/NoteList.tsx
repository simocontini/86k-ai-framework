/** Props-only list for note rows (ARC-5). */
import type { NoteRow } from "../domain/note-view.ts";

/** The rows to display for the selected tenant. */
export interface NoteListProps {
  rows: readonly NoteRow[];
}

/** Renders note titles or the empty list state. */
export function NoteList({ rows }: NoteListProps) {
  if (rows.length === 0) return <p>No notes yet.</p>;
  return (
    <ul>
      {rows.map((row) => <li key={row.id}>{row.title}</li>)}
    </ul>
  );
}
