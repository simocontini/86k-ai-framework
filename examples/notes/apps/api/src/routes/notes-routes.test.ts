import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { SessionUser } from "../domain/access.ts";
import { createInMemoryNoteRepository } from "../repositories/note-repository.ts";
import { createNoteService } from "../services/note-service.ts";
import { createNoteRoutes } from "./notes.ts";

const VIEWER: SessionUser = { id: "viewer-1", role: "viewer", tenantIds: ["tenant-1"] };
const EDITOR: SessionUser = { ...VIEWER, id: "editor-1", role: "editor" };
const ADMIN: SessionUser = { ...VIEWER, id: "admin-1", role: "admin" };
const NOTE = { id: "draft", tenantId: "tenant-1", title: "First draft" };
const COLLECTION = { tenantId: "tenant-1" };
const RESOURCE = { ...COLLECTION, noteId: "draft" };

function buildRoutes() {
  const repository = createInMemoryNoteRepository([NOTE]);
  const service = createNoteService({ repository, generateId: () => "new-note" });
  return createNoteRoutes(service);
}

void describe("notes routes", () => {
  void it("responds to list with a 200 items envelope", async () => {
    const response = await buildRoutes().listNotes({ user: VIEWER, params: COLLECTION, body: undefined }, { afterId: "", limit: 20 });
    assert.deepEqual(response, { status: 200, body: { items: [NOTE] } });
  });

  void it("responds to get with a 200 note", async () => {
    const response = await buildRoutes().getNote({ user: VIEWER, params: RESOURCE, body: undefined });
    assert.deepEqual(response, { status: 200, body: NOTE });
  });

  void it("responds to create with a 201 note", async () => {
    const response = await buildRoutes().createNote({ user: EDITOR, params: COLLECTION, body: { title: " New note " } });
    assert.deepEqual(response, { status: 201, body: { id: "new-note", tenantId: "tenant-1", title: "New note" } });
  });

  void it("responds to update with a 200 note", async () => {
    const response = await buildRoutes().updateNote({ user: EDITOR, params: RESOURCE, body: { title: "Revision" } });
    assert.deepEqual(response, { status: 200, body: { id: "draft", tenantId: "tenant-1", title: "Revision" } });
  });

  void it("responds to delete with a bodyless 204", async () => {
    const response = await buildRoutes().deleteNote({ user: ADMIN, params: RESOURCE, body: undefined });
    assert.deepEqual(response, { status: 204 });
  });

  void it("responds to a blank title with a 400 and a field error", async () => {
    const response = await buildRoutes().createNote({ user: EDITOR, params: COLLECTION, body: { title: " " } });
    assert.deepEqual(response, {
      status: 400,
      body: { type: "urn:keel:notes:validation_failed", status: 400, title: "Invalid request", detail: "Invalid note", errors: [{ path: "title", message: "Enter a title" }] },
    });
  });

  void it("responds to a forbidden role with a 403 error", async () => {
    const response = await buildRoutes().deleteNote({ user: EDITOR, params: RESOURCE, body: undefined });
    assert.deepEqual(response, { status: 403, body: { type: "urn:keel:notes:forbidden", title: "Forbidden", status: 403, detail: "You cannot access these notes" } });
  });

  void it("responds to a missing note with a 404 error", async () => {
    const request = { user: VIEWER, params: { ...RESOURCE, noteId: "missing" }, body: undefined };
    const response = await buildRoutes().getNote(request);
    assert.deepEqual(response, { status: 404, body: { type: "urn:keel:notes:not_found", title: "Not found", status: 404, detail: "Note not found" } });
  });
});
