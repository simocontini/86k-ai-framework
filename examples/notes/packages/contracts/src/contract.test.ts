import assert from "node:assert/strict";
import { it } from "node:test";
import { validateRequest, validateResponse } from "./generated/validators.mjs";

void it("validates the explicit write DTO for both operations", () => {
  for (const id of ["createNote", "updateNote"] as const) {
    assert.equal(validateRequest(id, "body", { title: "First" }), true);
    for (const body of [null, [], {}, Object.create({ title: "Foreign" }), { title: " " }, { title: "First", id: "n1" }]) {
      assert.equal(validateRequest(id, "body", body), false);
    }
  }
});

void it("validates NoteList and Problem Details response bodies against the contract", () => {
  const note = { id: "n1", tenantId: "t1", title: "First" };
  assert.equal(validateResponse("listNotes", 200, { items: [note] }), true);
  assert.equal(validateResponse("listNotes", 200, { items: [{ ...note, title: "" }] }), false);
  assert.equal(validateResponse("listNotes", 400, { code: "validation_failed" }), false);
  assert.equal(validateResponse("listNotes", 400, {
    type: "urn:keel:notes:validation_failed", title: "Invalid request", status: 400, detail: "Invalid note path or query",
  }), true);
});
