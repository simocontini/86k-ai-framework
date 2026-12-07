import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatContractLabel, toEmployeeRows } from "./employee-view.ts";

describe("employee view rules", () => {
  it("labels full and part time", () => {
    assert.equal(formatContractLabel(40), "Full time");
    assert.equal(formatContractLabel(20), "Part time (20 h/week)");
  });

  it("sorts rows by last name", () => {
    const rows = toEmployeeRows([
      { id: "2", firstName: "Luca", lastName: "Verdi", weeklyHours: 40 },
      { id: "1", firstName: "Anna", lastName: "Bianchi", weeklyHours: 20 },
    ]);
    assert.deepEqual(rows.map((row) => row.fullName), ["Anna Bianchi", "Luca Verdi"]);
  });
});
