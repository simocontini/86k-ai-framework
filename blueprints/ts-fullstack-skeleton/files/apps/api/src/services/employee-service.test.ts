import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { SessionUser } from "../domain/access.ts";
import { DomainError } from "../domain/errors.ts";
import { createInMemoryEmployeeRepository } from "../repositories/employee-repository.ts";
import { createEmployeeService } from "./employee-service.ts";

const consultant: SessionUser = { id: "u1", role: "consultant", companyIds: ["c1"] };
const anna = { id: "e1", companyId: "c1", firstName: "Anna", lastName: "Neri", weeklyHours: 40 };

/**
 * Builds a service over an in-memory repository.
 * @returns service under test
 */
function buildService() {
  let next = 1;
  return createEmployeeService({ repository: createInMemoryEmployeeRepository([anna]), generateId: () => `new-${next++}` });
}

describe("employee service", () => {
  it("lists the employees of an accessible company", async () => {
    assert.deepEqual(await buildService().listEmployees(consultant, "c1"), [anna]);
  });

  it("refuses another tenant's data (TST-4)", async () => {
    await assert.rejects(buildService().listEmployees(consultant, "c2"), (error: unknown) => error instanceof DomainError && error.code === "forbidden");
  });

  it("validates weekly hours with a field path", async () => {
    const attempt = buildService().createEmployee(consultant, "c1", { firstName: "Luca", lastName: "Bianchi", weeklyHours: 80 });
    await assert.rejects(attempt, (error: unknown) => error instanceof DomainError && error.details[0]?.path === "weeklyHours");
  });

  it("creates a valid employee", async () => {
    const created = await buildService().createEmployee(consultant, "c1", { firstName: "Luca", lastName: "Bianchi", weeklyHours: 20 });
    assert.equal(created.id, "new-1");
    assert.equal(created.companyId, "c1");
  });
});
