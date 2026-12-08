import assert from "node:assert/strict";
import { it } from "node:test";
import { QueryClient } from "@tanstack/react-query";
import { createNotesQueryOptions } from "./useNotes.ts";

void it("fetches consecutive pages from the generated operation with the server cursor", async (context) => {
  const urls: string[] = [];
  context.mock.method(globalThis, "fetch", async (input: string) => {
    urls.push(input);
    return urls.length === 1
      ? Response.json({ items: [], nextCursor: "second" })
      : Response.json({ items: [{ id: "n1", tenantId: "tenant-1", title: "First" }] });
  });
  const client = new QueryClient();
  const data = await client.fetchInfiniteQuery({ ...createNotesQueryOptions("tenant-1"), pages: 2 });
  assert.equal(data.pages[1]?.items[0]?.title, "First");
  assert.deepEqual(urls, ["/api/v2/tenants/tenant-1/notes", "/api/v2/tenants/tenant-1/notes?cursor=second"]);
});
