import { describe, expect, it } from "vitest";
import { deletionSubject } from "./BulkActionBar.tsx";
import { filterContexts, recentContexts } from "./context-filter.ts";
import { toggleRow, toggleVisible, visibleSelectionState } from "./data-table-selection.ts";
import { describeRange } from "./Pagination.tsx";
import { dismissToast, enqueueToast, MAX_TOASTS, toastDuration } from "./toast-queue.ts";

const noun = { one: "utente", many: "utenti" };

describe("DataTable selection", () => {
  it("toggles one row without mutating the selection", () => {
    const selection = new Set(["a"]);
    expect([...toggleRow(selection, "b")]).toEqual(["a", "b"]);
    expect([...toggleRow(selection, "a")]).toEqual([]);
    expect([...selection]).toEqual(["a"]);
  });

  it("reports all, mixed and none for the visible rows", () => {
    expect(visibleSelectionState(new Set(["a", "b"]), ["a", "b"])).toEqual({ isAll: true, isMixed: false });
    expect(visibleSelectionState(new Set(["a"]), ["a", "b"])).toEqual({ isAll: false, isMixed: true });
    expect(visibleSelectionState(new Set(), [])).toEqual({ isAll: false, isMixed: false });
  });

  it("selects the visible rows, then clears them, keeping other pages", () => {
    const selected = toggleVisible(new Set(["z"]), ["a", "b"]);
    expect([...selected].sort()).toEqual(["a", "b", "z"]);
    expect([...toggleVisible(selected, ["a", "b"])]).toEqual(["z"]);
  });
});

describe("Toast queue", () => {
  it("keeps at most three toasts, dropping the oldest", () => {
    const queue = [1, 2, 3, 4].reduce((current, id) => enqueueToast(current, { id, message: `m${id}` }), [] as ReturnType<typeof enqueueToast>);
    expect(queue.map((toast) => toast.id)).toEqual([2, 3, 4]);
    expect(queue).toHaveLength(MAX_TOASTS);
    expect(dismissToast(queue, 3).map((toast) => toast.id)).toEqual([2, 4]);
  });

  it("stays 5s, 8s with an action, or the given duration", () => {
    expect(toastDuration({ message: "Salvato" })).toBe(5000);
    expect(toastDuration({ message: "Eliminato", action: { label: "Annulla", onClick: () => undefined } })).toBe(8000);
    expect(toastDuration({ message: "Salvato", duration: 2000 })).toBe(2000);
  });
});

describe("ContextSwitcher search", () => {
  const items = [
    { id: "org-1", name: "Acme", initials: "AC" },
    { id: "org-2", name: "Beta Srl", initials: "BS" },
  ];

  it("matches name or id ignoring case", () => {
    expect(filterContexts(items, "beta").map((item) => item.id)).toEqual(["org-2"]);
    expect(filterContexts(items, "ORG-1").map((item) => item.id)).toEqual(["org-1"]);
    expect(filterContexts(items, "  ")).toBe(items);
  });

  it("lists recent contexts in their order and skips unknown ids", () => {
    expect(recentContexts(items, ["org-2", "missing", "org-1"]).map((item) => item.id)).toEqual(["org-2", "org-1"]);
  });
});

describe("Pagination and bulk copy", () => {
  it("describes the visible range", () => {
    expect(describeRange({ page: 2, pageSize: 25, total: 60, noun })).toContain("60");
  });

  it("names the deleted object", () => {
    expect(deletionSubject({ count: 1, noun, singleName: "Anna Neri" })).toBe("Anna Neri");
    expect(deletionSubject({ count: 1, noun })).toBe("1 utente");
    expect(deletionSubject({ count: 2, noun })).toBe("2 utenti");
  });
});
