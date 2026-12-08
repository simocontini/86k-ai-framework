import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { SessionUser } from "../domain/access.ts";
import { createInMemoryNoteRepository } from "../repositories/note-repository.ts";
import { createNoteService } from "./note-service.ts";

const VIEWER: SessionUser = { id: "viewer-1", role: "viewer", tenantIds: ["tenant-1"] };
const EDITOR: SessionUser = { id: "editor-1", role: "editor", tenantIds: ["tenant-1"] };
const ADMIN: SessionUser = { id: "admin-1", role: "admin", tenantIds: ["tenant-1"] };
const FIRST_NOTE = { id: "draft", tenantId: "tenant-1", title: "First draft" };
const SECOND_NOTE = { id: "draft", tenantId: "tenant-2", title: "Other tenant's draft" };
const PRIVATE_NOTE = { id: "private-note", tenantId: "tenant-2", title: "Private note" };

const PAGE = { afterId: "", limit: 20 };

function buildService(generateId = () => "new-note") {
  const repository = createInMemoryNoteRepository([FIRST_NOTE, SECOND_NOTE, PRIVATE_NOTE]);
  return createNoteService({ repository, generateId });
}

void describe("note service", () => {
  void it("lists only notes in the selected tenant for a viewer", async () => {
    assert.deepEqual(await buildService().listNotes(VIEWER, "tenant-1", PAGE), [FIRST_NOTE]);
  });

  void it("gets the note that matches both the tenant and note ID", async () => {
    const user: SessionUser = { ...VIEWER, tenantIds: ["tenant-1", "tenant-2"] };
    assert.deepEqual(await buildService().getNote(user, "tenant-2", "draft"), SECOND_NOTE);
  });

  void it("denies even an admin outside their listed tenants", async () => {
    const service = buildService();
    await assert.rejects(service.listNotes(ADMIN, "tenant-2", PAGE), { code: "forbidden" });
    await assert.rejects(service.getNote(ADMIN, "tenant-2", "draft"), { code: "forbidden" });
    await assert.rejects(service.createNote(ADMIN, "tenant-2", { title: "New title" }), { code: "forbidden" });
    await assert.rejects(service.updateNote(ADMIN, "tenant-2", "draft", { title: "New title" }), { code: "forbidden" });
    await assert.rejects(service.deleteNote(ADMIN, "tenant-2", "draft"), { code: "forbidden" });
  });

  void it("reports another tenant's note ID as missing within the selected tenant", async () => {
    const service = buildService();
    await assert.rejects(service.getNote(VIEWER, "tenant-1", "private-note"), { code: "not_found" });
    await assert.rejects(service.updateNote(EDITOR, "tenant-1", "private-note", { title: "New title" }), { code: "not_found" });
    await assert.rejects(service.deleteNote(ADMIN, "tenant-1", "private-note"), { code: "not_found" });
  });

  void it("denies a viewer's create and update requests", async () => {
    const service = buildService();
    await assert.rejects(service.createNote(VIEWER, "tenant-1", { title: "New title" }), { code: "forbidden" });
    await assert.rejects(service.updateNote(VIEWER, "tenant-1", "draft", { title: "New title" }), { code: "forbidden" });
    assert.deepEqual(await service.listNotes(VIEWER, "tenant-1", PAGE), [FIRST_NOTE]);
  });

  void it("creates a note with a trimmed title for an editor", async () => {
    const service = buildService();
    const note = await service.createNote(EDITOR, "tenant-1", { title: "  Release notes  " });

    assert.deepEqual(note, { id: "new-note", tenantId: "tenant-1", title: "Release notes" });
    assert.deepEqual(await service.getNote(VIEWER, "tenant-1", "new-note"), note);
  });

  void it("keeps the existing note when an ID conflicts within a tenant", async () => {
    const service = buildService(() => "draft");
    await assert.rejects(service.createNote(EDITOR, "tenant-1", { title: "New title" }), { code: "conflict" });
    assert.deepEqual(await service.listNotes(VIEWER, "tenant-1", PAGE), [FIRST_NOTE]);
  });

  void it("updates only the selected tenant's note for an editor", async () => {
    const service = buildService();
    const note = await service.updateNote(EDITOR, "tenant-1", "draft", { title: "  Revised  " });
    const user: SessionUser = { ...VIEWER, tenantIds: ["tenant-1", "tenant-2"] };

    assert.deepEqual(note, { id: "draft", tenantId: "tenant-1", title: "Revised" });
    assert.deepEqual(await service.getNote(user, "tenant-1", "draft"), note);
    assert.deepEqual(await service.getNote(user, "tenant-2", "draft"), SECOND_NOTE);
  });

  void it("reports a blank title on create and update without changing stored notes", async () => {
    const service = buildService();
    const input = { title: " \t\u00a0" };
    const error = { code: "validation_failed", details: [{ path: "title", message: "Enter a title" }] };

    await assert.rejects(service.createNote(EDITOR, "tenant-1", input), error);
    await assert.rejects(service.updateNote(EDITOR, "tenant-1", "draft", input), error);
    assert.deepEqual(await service.listNotes(VIEWER, "tenant-1", PAGE), [FIRST_NOTE]);
  });

  void it("denies deletion to viewers and editors", async () => {
    const service = buildService();
    await assert.rejects(service.deleteNote(VIEWER, "tenant-1", "draft"), { code: "forbidden" });
    await assert.rejects(service.deleteNote(EDITOR, "tenant-1", "draft"), { code: "forbidden" });
    assert.deepEqual(await service.listNotes(VIEWER, "tenant-1", PAGE), [FIRST_NOTE]);
  });

  void it("deletes only the selected tenant's note for an admin", async () => {
    const service = buildService();
    const user: SessionUser = { ...VIEWER, tenantIds: ["tenant-1", "tenant-2"] };

    await service.deleteNote(ADMIN, "tenant-1", "draft");

    assert.deepEqual(await service.listNotes(user, "tenant-1", PAGE), []);
    assert.deepEqual(await service.getNote(user, "tenant-2", "draft"), SECOND_NOTE);
  });
});
