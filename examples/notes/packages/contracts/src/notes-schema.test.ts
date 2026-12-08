import assert from "node:assert/strict";
import { it } from "node:test";
import { isNoteList } from "./generated/notes-contract.mjs";
import { parseNoteInput } from "./notes-schema.ts";

void it("creates an explicit write DTO from valid input", () => {
  const body = { title: " First note " };
  const input = parseNoteInput(body);

  assert.deepEqual(input, body);
  assert.notStrictEqual(input, body);
});

void it("rejects malformed, inherited, or extra fields in the write DTO", () => {
  const inherited = Object.create({ title: "Inherited" });
  for (const body of [null, [], {}, inherited, { title: 1 }, { title: " \u00a0" }, { title: "Valid", id: "note-1" }]) {
    assert.equal(parseNoteInput(body), null);
  }
});

void it("validates each note in a list against the response contract", () => {
  const note = { id: "note-1", tenantId: "tenant-1", title: "First note" };

  assert.equal(isNoteList({ items: [note] }), true);
  assert.equal(isNoteList({ items: [] }), true);
  assert.equal(isNoteList({ items: [note, { ...note, id: "" }] }), false);
  assert.equal(isNoteList({ items: [{ ...note, title: 1 }] }), false);
  assert.equal(isNoteList({ items: [{ ...note, discarded: true }] }), false);
});
