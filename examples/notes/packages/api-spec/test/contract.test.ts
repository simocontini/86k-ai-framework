import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { it } from "node:test";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { compileContract } from "../scripts/openapi.mjs";

const openApiUrl = new URL("../openapi.yaml", import.meta.url);
const codegenFile = fileURLToPath(new URL("../scripts/codegen.mjs", import.meta.url));

void it("keeps checked-in validators and types in sync with OpenAPI", () => {
  const result = spawnSync(process.execPath, [codegenFile, "--check"], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
});

void it("rejects an invalid documented response example", () => {
  const spec = parse(readFileSync(openApiUrl, "utf8"));
  spec.components.responses.CreatedNote.content["application/json"].example = { id: "note-1", title: "First note" };

  assert.throws(() => compileContract(spec), /POST .* 201.*tenantId/);
});

void it("requires a documented JSON example for a response body", () => {
  const spec = parse(readFileSync(openApiUrl, "utf8"));
  delete spec.components.responses.CreatedNote.content["application/json"].example;

  assert.throws(() => compileContract(spec), /POST .* 201.*example/);
});

void it("rejects a response schema that extends a closed write schema with an ID", () => {
  const spec = parse(readFileSync(openApiUrl, "utf8"));
  spec.components.schemas.Note = {
    allOf: [
      { $ref: "#/components/schemas/NoteInput" },
      { type: "object", required: ["id"], properties: { id: { type: "string" } } },
    ],
  };

  assert.throws(() => compileContract(spec), /GET .* 200.*additional properties/);
});
