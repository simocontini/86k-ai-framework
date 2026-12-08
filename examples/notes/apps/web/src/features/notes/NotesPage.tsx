/** Page composition for the Notes feature (ARC-6). */
import { NoteList } from "./components/NoteList.tsx";
import { useNotes } from "./hooks/useNotes.ts";

/** Renders the notes for the selected tenant. */
export function NotesPage({ tenantId }: { tenantId: string }) {
  const notes = useNotes(tenantId);
  return (
    <main>
      <h1>Notes</h1>
      {notes.isPending && <p>Loading notes…</p>}
      {notes.isError && <p>We could not load the notes.</p>}
      {notes.isSuccess && <NoteList rows={notes.data} />}
    </main>
  );
}
