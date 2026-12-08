import { infiniteQueryOptions, useInfiniteQuery } from "@tanstack/react-query";
import { notesClient } from "../../../shared/api/client.ts";
import { toNoteRows } from "../domain/note-view.ts";

/** Creates the paginated Notes query used by the page and preloading code. */
export function createNotesQueryOptions(tenantId: string) {
  return infiniteQueryOptions({
    queryKey: ["tenants", tenantId, "notes"],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) => notesClient.listNotes({
      path: { tenantId }, query: pageParam === undefined ? {} : { cursor: pageParam }, signal,
    }),
    getNextPageParam: (page) => page.nextCursor,
    select: (data) => toNoteRows(data.pages.flatMap((page) => page.items)),
  });
}

/** Loads selected tenant pages on demand and orders the displayed rows by title. */
export function useNotes(tenantId: string) {
  return useInfiniteQuery(createNotesQueryOptions(tenantId));
}
