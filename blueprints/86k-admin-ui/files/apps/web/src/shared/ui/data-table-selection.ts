/** Selection rules of the DataTable: pure functions over row ids. */

/**
 * Adds or removes one row from the selection.
 * @param selection current selection
 * @param id row id
 * @returns a new selection
 */
export function toggleRow(selection: ReadonlySet<string>, id: string): ReadonlySet<string> {
  const next = new Set(selection);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

/**
 * Describes the "select all" checkbox for the visible rows.
 * @param selection current selection
 * @param visibleIds ids of the rows on the page
 * @returns whether all are selected and whether the state is mixed
 */
export function visibleSelectionState(selection: ReadonlySet<string>, visibleIds: readonly string[]): { isAll: boolean; isMixed: boolean } {
  const selectedCount = visibleIds.filter((id) => selection.has(id)).length;
  const isAll = visibleIds.length > 0 && selectedCount === visibleIds.length;
  return { isAll, isMixed: selectedCount > 0 && !isAll };
}

/**
 * Selects every visible row, or clears them when all are already selected.
 * @param selection current selection
 * @param visibleIds ids of the rows on the page
 * @returns a new selection
 */
export function toggleVisible(selection: ReadonlySet<string>, visibleIds: readonly string[]): ReadonlySet<string> {
  const next = new Set(selection);
  const { isAll } = visibleSelectionState(selection, visibleIds);
  for (const id of visibleIds) {
    if (isAll) next.delete(id);
    else next.add(id);
  }
  return next;
}
