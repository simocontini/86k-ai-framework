/**
 * Presentational list (ARC-7: props only, no fetching).
 */
import type { EmployeeRow } from "../domain/employee-view.ts";

export interface EmployeeListProps {
  rows: readonly EmployeeRow[];
}

/**
 * Renders the employee rows or an actionable empty state.
 * @param props rows to show
 * @returns list markup
 */
export function EmployeeList({ rows }: EmployeeListProps) {
  if (rows.length === 0) return <p>No employees yet. Add the first one to start.</p>;
  return (
    <ul>
      {rows.map((row) => (
        <li key={row.id}>
          <strong>{row.fullName}</strong> <span>{row.contractLabel}</span>
        </li>
      ))}
    </ul>
  );
}
