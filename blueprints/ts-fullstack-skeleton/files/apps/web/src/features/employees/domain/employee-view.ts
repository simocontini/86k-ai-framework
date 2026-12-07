/**
 * Presentation rules for employees (pure: no React, no fetch). Tested with node --test.
 */

export interface EmployeeDto {
  id: string;
  firstName: string;
  lastName: string;
  weeklyHours: number;
}

export interface EmployeeRow {
  id: string;
  fullName: string;
  contractLabel: string;
}

const FULL_TIME_WEEKLY_HOURS = 40;

/**
 * Formats the contract label shown in lists.
 * @param weeklyHours contract hours per week
 * @returns "Full time" or "Part time (N h/week)"
 */
export function formatContractLabel(weeklyHours: number): string {
  return weeklyHours >= FULL_TIME_WEEKLY_HOURS ? "Full time" : `Part time (${weeklyHours} h/week)`;
}

/**
 * Maps API employees to list rows sorted by last name.
 * @param employees employees from the API
 * @returns rows ready for the list component
 */
export function toEmployeeRows(employees: readonly EmployeeDto[]): EmployeeRow[] {
  return [...employees]
    .sort((left, right) => left.lastName.localeCompare(right.lastName))
    .map((employee) => ({
      id: employee.id,
      fullName: `${employee.firstName} ${employee.lastName}`,
      contractLabel: formatContractLabel(employee.weeklyHours),
    }));
}
