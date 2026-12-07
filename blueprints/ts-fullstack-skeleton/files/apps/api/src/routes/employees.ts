/**
 * HTTP adapter for employees (ARC-3): read the validated request, call one service, map the result.
 * Operations: listEmployees, createEmployee (packages/api-spec/openapi.yaml).
 */
import { toErrorResponse, type HttpRequest, type HttpResponse } from "../lib/http.ts";
import type { Employee } from "../domain/employee.ts";
import type { EmployeeService, NewEmployeeInput } from "../services/employee-service.ts";

/**
 * Builds the employees route handlers.
 * @param service employees service
 * @returns handlers keyed by operationId
 */
export function createEmployeeRoutes(service: EmployeeService) {
  return {
    async listEmployees(request: HttpRequest): Promise<HttpResponse<{ items: Employee[] }>> {
      try {
        const items = await service.listEmployees(request.user, request.params.companyId ?? "");
        return { status: 200, body: { items } };
      } catch (error) {
        return toErrorResponse(error);
      }
    },
    async createEmployee(request: HttpRequest<NewEmployeeInput>): Promise<HttpResponse<Employee>> {
      try {
        const created = await service.createEmployee(request.user, request.params.companyId ?? "", request.body);
        return { status: 201, body: created };
      } catch (error) {
        return toErrorResponse(error);
      }
    },
  };
}
