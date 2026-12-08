import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { compareRouteManifest, ROUTE_REPORT, writeRouteManifest } from "../api/routes.mjs";
import { checkApi } from "../checks/api.mjs";
import { createRepo } from "./helpers.mjs";

const NOTE_PATH = "/api/v1/notes/{id}";
const NOTE_GET = { method: "get", path: NOTE_PATH, id: "getNote" };

describe("API gate", () => {
  it("accepts an empty consumer and rejects a route introduced before the contract", async () => {
    const repo = createRepo({ "apps/api/src/routes/README.md": "HTTP adapters.\n" });
    const check = () => checkApi({ cwd: repo.dir, base: repo.base });
    assert.deepEqual((await check()).errors, []);
    repo.write({ "apps/api/src/routes/example.ts": "export {};\n" });
    repo.commit("Register an endpoint");
    assert.match((await check()).errors.join("\n"), /Missing packages\/api-spec\/openapi.yaml/);
  });

  it("rejects deletion of the last committed API contract", async () => {
    const repo = createRepo({ "packages/api-spec/openapi.yaml": "openapi: 3.1.0\n" });
    fs.unlinkSync(path.join(repo.dir, "packages/api-spec/openapi.yaml"));
    repo.commit("Delete the API definition");
    const result = await checkApi({ cwd: repo.dir, base: repo.base });
    assert.match(result.errors.join("\n"), /Add or restore the API contract/);
  });

  it("writes the router manifest and matches methods without case sensitivity", () => {
    const repo = createRepo();
    writeRouteManifest(repo.dir, [{ method: "GET", path: NOTE_PATH, operationId: "getNote" }]);
    const report = JSON.parse(fs.readFileSync(path.join(repo.dir, ROUTE_REPORT), "utf8"));
    assert.deepEqual(compareRouteManifest([NOTE_GET], report), []);
  });

  it("reports missing, extra, duplicate and incorrectly named routes", () => {
    const report = { routes: [
      { method: "GET", path: NOTE_PATH, operationId: "getNote" },
      { method: "get", path: NOTE_PATH, operationId: "viewNote" },
      { method: "POST", path: "/api/v1/notes", operationId: "createNote" },
    ] };
    const operations = [NOTE_GET, { method: "delete", path: NOTE_PATH, id: "deleteNote" }];
    const errors = compareRouteManifest(operations, report).join("\n");
    assert.match(errors, /more than once/);
    assert.match(errors, /uses operationId 'viewNote'/);
    assert.match(errors, /DELETE .*is in OpenAPI but is not registered/);
    assert.match(errors, /POST .*registered by the backend but is missing/);
  });
});
