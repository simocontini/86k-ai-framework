# CMT — Comments

Comments explain **why** and **contracts**; code explains **what**.

| ID | Rule | Enforcement |
|---|---|---|
| CMT-1 | Every exported function in non-UI code (`.ts`/`.js`, not tests) MUST have a JSDoc block: one sentence on purpose, then `@param`/`@returns` when names and types do not already say everything (units, ranges, null meaning, thrown errors). | eslint `keel/require-doc-comment` |
| CMT-2 | Every module with non-obvious responsibility starts with a header comment: what it owns, what it must not do, links to the relevant doc or ADR. | review |
| CMT-3 | Inline comments explain intent, constraints, workarounds or references (law, ticket, RFC, ADR). Comments that restate the code MUST be removed. | review |
| CMT-4 | `TODO`/`FIXME` MUST reference an issue: `// TODO(#123): ...`. Untracked TODOs are rejected in review. | review |
| CMT-5 | Do not leave commented-out code; git keeps history. | review |
| CMT-6 | Domain formulas cite their source (regulation article, contract clause, spec section) next to the code. | review |
| CMT-7 | Comments are in English and updated in the same commit as the code they describe. A stale comment is a bug. | review |

## Example

```ts
/**
 * Computes the number of pages needed for a list.
 * @param itemCount total items (non-negative integer)
 * @param pageSize maximum items per page (positive integer)
 * @returns at least one page, including a partially filled final page
 */
export function calculatePageCount(itemCount: number, pageSize: number): number {
  // An empty collection has one renderable page so the UI can show its empty state.
  return Math.max(1, Math.ceil(itemCount / pageSize));
}
```
