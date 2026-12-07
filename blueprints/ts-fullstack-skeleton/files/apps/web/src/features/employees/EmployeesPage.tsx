/**
 * Page composition (ARC-8): wires the hook to the component and handles loading and error states.
 */
import { EmployeeList } from "./components/EmployeeList.tsx";
import { useEmployees } from "./hooks/useEmployees.ts";

/**
 * Employees page of a company.
 * @param props company to show
 * @returns page markup
 */
export function EmployeesPage({ companyId }: { companyId: string }) {
  const employees = useEmployees(companyId);
  if (employees.isPending) return <p>Loading employees…</p>;
  if (employees.isError) return <p>We could not load the employees. Try again in a moment.</p>;
  return (
    <main>
      <h1>Employees</h1>
      <EmployeeList rows={employees.data} />
    </main>
  );
}
