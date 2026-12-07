/**
 * Data access for employees (ARC-2). The production implementation uses the database package with
 * parameterized queries (SEC-4) inside the transaction passed by the service; the in-memory one
 * below serves tests and local demos.
 */
import type { Employee } from "../domain/employee.ts";

export interface EmployeeRepository {
  listByCompany(companyId: string): Promise<Employee[]>;
  insert(employee: Employee): Promise<Employee>;
}

/**
 * Creates an in-memory repository (tests, demos).
 * @param seed initial rows
 * @returns repository backed by an array
 */
export function createInMemoryEmployeeRepository(seed: readonly Employee[] = []): EmployeeRepository {
  const rows = [...seed];
  return {
    listByCompany: async (companyId) => rows.filter((row) => row.companyId === companyId),
    insert: async (employee) => {
      rows.push(employee);
      return employee;
    },
  };
}
