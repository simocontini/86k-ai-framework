# Employees (reference feature)

Example feature that shows every layer of the ts-fullstack profile. Copy its shape, then delete it.

| Layer | File | Rule |
|---|---|---|
| Contract | `packages/api-spec/openapi.yaml` (`listEmployees`, `createEmployee`) | API-1 |
| Migration | `packages/db/migrations/0001_create_employees.sql` | DB-1, DB-6 |
| Domain (pure) | `apps/api/src/domain/employee.ts`, `access.ts` | ARC-1 |
| Repository | `apps/api/src/repositories/employee-repository.ts` | ARC-2 |
| Service | `apps/api/src/services/employee-service.ts` | ARC-4 |
| Route | `apps/api/src/routes/employees.ts` | ARC-3 |
| FE domain | `apps/web/src/features/employees/domain/employee-view.ts` | ARC-5 |
| FE hook | `apps/web/src/features/employees/hooks/useEmployees.ts` | ARC-6 |
| FE component | `apps/web/src/features/employees/components/EmployeeList.tsx` | ARC-7 |
| FE page | `apps/web/src/features/employees/EmployeesPage.tsx` | ARC-8 |

## Rules
- Weekly hours between 1 and 60; part-time ratio = hours / 40, capped at 1.
- A user sees only the companies listed in their session; admins see all (deny by default).

## Tests
`pnpm test` runs the domain, service and FE domain tests with `node --test` (no extra dependency).
