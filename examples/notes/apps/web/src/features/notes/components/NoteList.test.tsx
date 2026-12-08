import assert from "node:assert/strict";
import { Children, isValidElement } from "react";
import { it, vi } from "vitest";
import { Button } from "../../../shared/ui/Button.tsx";
import { NoteList } from "./NoteList.tsx";

void it("requests the next page through the continuation control", () => {
  const fetchNextPage = vi.fn(async () => {});
  const view = NoteList({ rows: [], hasNextPage: true, isFetchingNextPage: false, fetchNextPage });
  const button = Children.toArray(view.props.children).find((child) => isValidElement(child) && child.type === Button);
  assert.ok(isValidElement<{ onClick: () => void }>(button));
  button.props.onClick();
  assert.equal(fetchNextPage.mock.calls.length, 1);
});
