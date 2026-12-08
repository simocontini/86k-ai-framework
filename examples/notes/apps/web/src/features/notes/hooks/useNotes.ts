/**
 * Owns fetching and display selection for the Notes page (ARC-5).
 */
import { useQuery } from "@tanstack/react-query";
import { isNoteList } from "../../../../../../packages/contracts/src/generated/notes-contract.mjs";
import { getJson } from "../../../shared/api/client.ts";
import { toNoteRows } from "../domain/note-view.ts";

/** Loads display rows for the selected tenant's notes. */
export function useNotes(tenantId: string) {
  return useQuery({
    queryKey: ["tenants", tenantId, "notes"],
    queryFn: () => getJson(`/api/tenants/${encodeURIComponent(tenantId)}/notes`, isNoteList),
    select: (body) => toNoteRows(body.items),
  });
}
