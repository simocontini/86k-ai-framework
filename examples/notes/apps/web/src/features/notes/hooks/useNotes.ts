import { useInfiniteQuery } from "@tanstack/react-query";
import { notesClient } from "../../../shared/api/client.ts";
import { toNoteRows } from "../domain/note-view.ts";

/** Loads selected tenant pages on demand and orders the displayed rows by title. */
export function useNotes(tenantId: string) {
  return useInfiniteQuery({
    queryKey: ["tenants", tenantId, "notes"],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) => notesClient.listNotes({
      path: { tenantId }, query: pageParam === undefined ? {} : { cursor: pageParam }, signal,
    }),
    getNextPageParam: (page) => page.nextCursor,
    select: (data) => toNoteRows(data.pages.flatMap((page) => page.items)),
  });
}
