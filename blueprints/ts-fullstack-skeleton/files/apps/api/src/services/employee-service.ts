/**
 * Employees use cases (ARC-4): authorize, apply domain rules, call the repository.
 * No HTTP types here: routes adapt requests to these functions.
 */
import { canAccessCompany, type SessionUser } from "../domain/access.ts";
import { validateWeeklyHours, type Employee } from "../domain/employee.ts";
import { DomainError } from "../domain/errors.ts";
import type { EmployeeRepository } from "../repositories/employee-repository.ts";

export interface NewEmployeeInput {
  firstName: string;
  lastName: string;
  weeklyHours: number;
}

export interface EmployeeService {
  listEmployees(user: SessionUser, companyId: string): Promise<Employee[]>;
  createEmployee(user: SessionUser, companyId: string, input: NewEmployeeInput): Promise<Employee>;
}

/**
 * Throws `forbidden` unless the user may access the company (SEC-2).
 * @param user authenticated user
 * @param companyId company owning the data
 */
function assertCompanyAccess(user: SessionUser, companyId: string): void {
  if (!canAccessCompany(user, companyId)) throw new DomainError("forbidden", "You cannot access this company");
}

/**
 * Builds the employees service.
 * @param dependencies repository and id generator (injected for tests)
 * @returns the service
 */
export function createEmployeeService(dependencies: { repository: EmployeeRepository; generateId: () => string }): EmployeeService {
  const { repository, generateId } = dependencies;
  return {
    async listEmployees(user, companyId) {
      assertCompanyAccess(user, companyId);
      return repository.listByCompany(companyId);
    },
    async createEmployee(user, companyId, input) {
      assertCompanyAccess(user, companyId);
      const hoursError = validateWeeklyHours(input.weeklyHours);
      if (hoursError) throw new DomainError("validation_failed", "Invalid employee", [{ path: "weeklyHours", message: hoursError }]);
      return repository.insert({ id: generateId(), companyId, ...input });
    },
  };
}
