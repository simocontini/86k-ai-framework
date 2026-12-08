/** Props-only list for note rows (ARC-5). */
import { Button } from "../../../shared/ui/Button.tsx";
import type { NoteRow } from "../domain/note-view.ts";

/** Display state and the action for requesting another page. */
export interface NoteListProps {
  rows: readonly NoteRow[];
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => Promise<unknown>;
}

/** Renders note titles, the empty state and the optional pagination control. */
export function NoteList({ rows, hasNextPage, isFetchingNextPage, fetchNextPage }: NoteListProps) {
  return (
    <>
      {rows.length === 0 ? <p>No notes yet.</p> : (
        <ul>{rows.map((row) => <li key={row.id}>{row.title}</li>)}</ul>
      )}
      {hasNextPage && <Button disabled={isFetchingNextPage}
        onClick={() => { void fetchNextPage(); }}>Load more notes</Button>}
    </>
  );
}
