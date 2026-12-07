# CMT — Comments

Comments explain **why** and **contracts**; code explains **what**.

| ID | Rule | Enforcement |
|---|---|---|
| CMT-1 | Every exported function in non-UI code (`.ts`/`.js`, not tests) MUST have a JSDoc block: one sentence on purpose, then `@param`/`@returns` when names and types do not already say everything (units, ranges, null meaning, thrown errors). | eslint `86k/require-doc-comment` |
| CMT-2 | Every module with non-obvious responsibility starts with a header comment: what it owns, what it must not do, links to the relevant doc or ADR. | review |
| CMT-3 | Inline comments explain intent, constraints, workarounds or references (law, ticket, RFC, ADR). Comments that restate the code MUST be removed. | review |
| CMT-4 | `TODO`/`FIXME` MUST reference an issue: `// TODO(#123): ...`. Untracked TODOs are rejected in review. | review |
| CMT-5 | Do not leave commented-out code; git keeps history. | review |
| CMT-6 | Domain formulas cite their source (regulation article, contract clause, spec section) next to the code. | review |
| CMT-7 | Comments are in English and updated in the same commit as the code they describe. A stale comment is a bug. | review |

## Example

```ts
/**
 * Computes the monthly base salary from the annual gross amount.
 * The annual amount is all-inclusive: it already contains the extra monthly payments.
 * @param annualGrossCents annual gross salary in cents (> 0)
 * @param monthlyPaymentsPerYear total payments per year (12, 13 or 14)
 * @returns monthly base in cents, rounded half-up
 */
export function calculateMonthlyBase(annualGrossCents: number, monthlyPaymentsPerYear: number): number {
  // Rounding per payroll rule 4.2 (see docs/domain/rounding.md).
  return Math.round(annualGrossCents / monthlyPaymentsPerYear);
}
```
