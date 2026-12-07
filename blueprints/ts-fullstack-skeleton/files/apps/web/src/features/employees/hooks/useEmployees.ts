/**
 * Server state for the employee list (ARC-6: fetching lives in hooks only).
 */
import { useQuery } from "@tanstack/react-query";
import { getJson } from "../../../shared/api/client.ts";
import { toEmployeeRows, type EmployeeDto } from "../domain/employee-view.ts";

/**
 * Loads the employees of a company as list rows.
 * @param companyId company to load
 * @returns React Query result with rows
 */
export function useEmployees(companyId: string) {
  return useQuery({
    queryKey: ["companies", companyId, "employees"],
    queryFn: () => getJson<{ items: EmployeeDto[] }>(`/api/companies/${encodeURIComponent(companyId)}/employees`),
    select: (body) => toEmployeeRows(body.items),
  });
}
