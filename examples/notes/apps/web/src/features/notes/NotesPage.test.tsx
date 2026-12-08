import assert from "node:assert/strict";
import { it } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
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
