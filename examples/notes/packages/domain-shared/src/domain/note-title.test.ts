import assert from "node:assert/strict";
import { it } from "node:test";
import { normalizeNoteTitle } from "./note-title.ts";

void it("rejects blank note titles after trimming whitespace", () => {
  assert.equal(normalizeNoteTitle(""), null);
  assert.equal(normalizeNoteTitle(" \t\n\u00a0\ufeff"), null);
});

void it("trims surrounding whitespace and keeps whitespace within the title", () => {
  assert.equal(normalizeNoteTitle(" \t Release  notes \n"), "Release  notes");
});
