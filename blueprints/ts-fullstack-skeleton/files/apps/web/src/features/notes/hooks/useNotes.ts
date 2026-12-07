/**
 * Owns fetching and display selection for the Notes page (ARC-5).
 */
import { useQuery } from "@tanstack/react-query";
import { getJson } from "../../../shared/api/client.ts";
import { toNoteRows, type NoteDto } from "../domain/note-view.ts";

/** Loads display rows for the selected tenant's notes. */
export function useNotes(tenantId: string) {
  return useQuery({
    queryKey: ["tenants", tenantId, "notes"],
    queryFn: () => getJson<{ items: NoteDto[] }>(`/api/tenants/${encodeURIComponent(tenantId)}/notes`),
    select: (body) => toNoteRows(body.items),
  });
}
