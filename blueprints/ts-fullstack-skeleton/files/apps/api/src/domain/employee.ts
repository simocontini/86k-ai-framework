/**
 * Employee rules (pure: no I/O, no framework). Owned by the employees feature.
 * See docs/features/employees.md.
 */

export interface Employee {
  id: string;
  companyId: string;
  firstName: string;
  lastName: string;
  /** Contract hours per week, 1–60 (ARC-1: validated here, constrained again in the database). */
  weeklyHours: number;
}

export const MIN_WEEKLY_HOURS = 1;
export const MAX_WEEKLY_HOURS = 60;
export const FULL_TIME_WEEKLY_HOURS = 40;

/**
 * Validates contract hours per week.
 * @param weeklyHours hours per week as received
 * @returns an error message, or null when valid
 */
export function validateWeeklyHours(weeklyHours: number): string | null {
  if (!Number.isFinite(weeklyHours)) return "weeklyHours must be a number";
  if (weeklyHours < MIN_WEEKLY_HOURS || weeklyHours > MAX_WEEKLY_HOURS) {
    return `weeklyHours must be between ${MIN_WEEKLY_HOURS} and ${MAX_WEEKLY_HOURS}`;
  }
  return null;
}

/**
 * Computes the part-time ratio of an employee.
 * @param weeklyHours contract hours per week
 * @returns ratio in the range 0–1 (1 = full time), rounded to 4 decimals
 */
export function calculatePartTimeRatio(weeklyHours: number): number {
  return Math.round((Math.min(weeklyHours, FULL_TIME_WEEKLY_HOURS) / FULL_TIME_WEEKLY_HOURS) * 10_000) / 10_000;
}
