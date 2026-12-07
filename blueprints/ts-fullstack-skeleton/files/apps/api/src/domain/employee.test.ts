import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { canAccessCompany } from "./access.ts";
import { calculatePartTimeRatio, validateWeeklyHours } from "./employee.ts";

describe("employee rules", () => {
  it("accepts weekly hours within 1–60 and rejects the rest", () => {
    assert.equal(validateWeeklyHours(40), null);
    assert.equal(validateWeeklyHours(1), null);
    assert.match(validateWeeklyHours(0) ?? "", /between 1 and 60/);
    assert.match(validateWeeklyHours(61) ?? "", /between 1 and 60/);
    assert.match(validateWeeklyHours(Number.NaN) ?? "", /must be a number/);
  });

  it("computes the part-time ratio capped at full time", () => {
    assert.equal(calculatePartTimeRatio(20), 0.5);
    assert.equal(calculatePartTimeRatio(40), 1);
    assert.equal(calculatePartTimeRatio(48), 1);
  });
});

describe("access rules", () => {
  it("denies by default and grants only listed companies", () => {
    const consultant = { id: "u1", role: "consultant" as const, companyIds: ["c1"] };
    assert.equal(canAccessCompany(consultant, "c1"), true);
    assert.equal(canAccessCompany(consultant, "c2"), false);
    assert.equal(canAccessCompany({ id: "a", role: "admin", companyIds: [] }, "c2"), true);
  });
});
