import assert from "node:assert/strict";
import { it } from "node:test";
import { getJson } from "./client.ts";

const isString = (value: unknown): value is string => typeof value === "string";

void it("returns a successful JSON body that passes its validator", async () => {
  assert.equal(await getJson("data:application/json,%22valid%22", isString), "valid");
});

void it("rejects a successful JSON body that fails its validator", async () => {
  await assert.rejects(getJson("data:application/json,42", isString), /invalid API response/i);
});
