// @vitest-environment happy-dom
import assert from "node:assert/strict";
import { act } from "react";
import { it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { NotesPage } from "./NotesPage.tsx";

function renderPage(client: QueryClient) {
  return renderToStaticMarkup(<QueryClientProvider client={client}><NotesPage tenantId="tenant-1" /></QueryClientProvider>);
}

void it("shows loading before the first page finishes", () => {
  const client = new QueryClient();
  assert.match(renderPage(client), /Loading notes/);
});

void it("renders escaped notes and the continuation control when more notes exist", () => {
  const client = new QueryClient();
  client.setQueryData(["tenants", "tenant-1", "notes"], {
    pages: [{ items: [{ id: "n1", tenantId: "tenant-1", title: "<hello>" }], nextCursor: "c2" }],
    pageParams: [undefined],
  });
  const html = renderPage(client);
  assert.match(html, /<li>&lt;hello&gt;<\/li>/);
  assert.match(html, /<button[^>]*>Load more notes<\/button>/);
});

void it("uses the empty state and hides continuation for the final page", () => {
  const client = new QueryClient();
  client.setQueryData(["tenants", "tenant-1", "notes"], { pages: [{ items: [] }], pageParams: [undefined] });
  const html = renderPage(client);
  assert.match(html, /No notes yet/);
  assert.doesNotMatch(html, /Load more notes/);
});

void it("loads the next page when the user clicks the continuation control", async () => {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
  client.setQueryData(["tenants", "tenant-1", "notes"], {
    pages: [{ items: [], nextCursor: "second" }],
    pageParams: [undefined],
  });
  const reply = { items: [{ id: "n2", tenantId: "tenant-1", title: "Next note" }] };
  const fetch = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(Response.json(reply));
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  try {
    await act(async () => root.render(<QueryClientProvider client={client}><NotesPage tenantId="tenant-1" /></QueryClientProvider>));
    const button = container.querySelector("button");
    assert.ok(button);
    await act(async () => {
      button.dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true }));
      await vi.waitFor(() => assert.match(String(fetch.mock.calls[0]?.[0]), /\?cursor=second$/));
    });
  } finally {
    await act(async () => root.unmount());
    container.remove();
    client.clear();
    fetch.mockRestore();
    vi.unstubAllGlobals();
  }
});
