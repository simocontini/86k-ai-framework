import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { toNoteRows } from "./note-view.ts";

describe("note view", () => {
  it("sorts the transformed rows by their titles without mutating the response", () => {
    const notes = [
      { id: "b", tenantId: "tenant-1", title: " Zebra " },
      { id: "a", tenantId: "tenant-1", title: "Apple" },
    ];

    assert.deepEqual(toNoteRows(notes), [{ id: "a", title: "Apple" }, { id: "b", title: "Zebra" }]);
    assert.deepEqual(notes.map((note) => note.title), [" Zebra ", "Apple"]);
  });

  it("gives a display title to a blank legacy note", () => {
    const notes = [{ id: "legacy", tenantId: "tenant-1", title: "\u00a0" }];
    assert.deepEqual(toNoteRows(notes), [{ id: "legacy", title: "Untitled note" }]);
  });
});
