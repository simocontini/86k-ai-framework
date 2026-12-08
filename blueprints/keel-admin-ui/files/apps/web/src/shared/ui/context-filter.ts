/** Search and grouping rules of the ContextSwitcher: pure functions. */

export interface ContextItem {
  id: string;
  name: string;
  initials: string;
  meta?: string;
}

/**
 * Keeps the contexts whose name or id contains the query, ignoring case.
 * @param items all contexts
 * @param query search text
 * @returns the matching contexts
 */
export function filterContexts(items: readonly ContextItem[], query: string): readonly ContextItem[] {
  const needle = query.trim().toLowerCase();
  if (needle === "") return items;
  return items.filter((item) => item.name.toLowerCase().includes(needle) || item.id.toLowerCase().includes(needle));
}

/**
 * Picks the recent contexts in the order of `recentIds`.
 * @param items all contexts
 * @param recentIds ids of the recent contexts
 * @returns the recent contexts that exist
 */
export function recentContexts(items: readonly ContextItem[], recentIds: readonly string[]): readonly ContextItem[] {
  return recentIds.flatMap((id) => items.filter((item) => item.id === id));
}
