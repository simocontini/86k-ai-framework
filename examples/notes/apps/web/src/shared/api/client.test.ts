import assert from "node:assert/strict";
import { it } from "node:test";
import { createClient } from "../../../../../packages/contracts/src/generated/client.mjs";

void it("uses the generated list operation and validates its response", async () => {
  const page = { items: [{ id: "n1", tenantId: "tenant/a", title: "First" }] };
  const client = createClient({ baseUrl: "https://notes.example.test", fetch: async (input, init) => {
    const request = new Request(input, init);
    const url = new URL(request.url);
    assert.equal(url.pathname, "/api/v2/tenants/tenant%2Fa/notes");
    assert.equal(url.searchParams.get("limit"), "2");
    assert.equal(request.credentials, "same-origin");
    return Response.json(page);
  } });
  assert.deepEqual(await client.listNotes({ path: { tenantId: "tenant/a" }, query: { limit: 2 } }), page);
});

void it("rejects malformed success data at the client boundary", async () => {
  const client = createClient({ baseUrl: "https://notes.example.test", fetch: async () => Response.json({ items: [42] }) });
  await assert.rejects(client.listNotes({ path: { tenantId: "tenant-1" } }));
});
