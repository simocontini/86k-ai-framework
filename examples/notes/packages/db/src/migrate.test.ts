import assert from "node:assert/strict";
import { it } from "node:test";
import { checksumMigration, findPendingMigrations } from "./migrate.ts";

void it("uses the same checksum with CRLF and LF files", () => {
  assert.equal(checksumMigration("SELECT 1;\r\n"), checksumMigration("SELECT 1;\n"));
  assert.notEqual(checksumMigration("SELECT 2;\n"), checksumMigration("SELECT 1;\n"));
});

void it("reports zero pending migrations on the second run", () => {
  const first = { name: "0001_initial.sql", checksum: "initial", sql: "SELECT 1;" };
  assert.deepEqual(findPendingMigrations([first], new Map()), [first]);
  assert.deepEqual(findPendingMigrations([first], new Map([[first.name, "initial"]])), []);
});

void it("rejects edits to an applied migration", () => {
  const edited = { name: "0001_initial.sql", checksum: "edited", sql: "SELECT 2;" };
  assert.throws(() => findPendingMigrations([edited], new Map([[edited.name, "original"]])), /checksum mismatch.*0001_initial\.sql/i);
});

void it("requires a verified baseline for a legacy migration entry without a checksum", () => {
  const first = { name: "0001_initial.sql", checksum: "initial", sql: "SELECT 1;" };
  assert.throws(() => findPendingMigrations([first], new Map([[first.name, ""]])), /no checksum.*0001_initial\.sql/i);
});

void it("accepts an empty ledger and rejects a missing applied file even when the checkout is empty", () => {
  assert.deepEqual(findPendingMigrations([], new Map()), []);
  const applied = new Map([["0001_initial.sql", "original"]]);
  assert.throws(() => findPendingMigrations([], applied), /applied migration is missing.*0001_initial\.sql/i);
});
