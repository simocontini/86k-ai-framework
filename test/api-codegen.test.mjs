import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { it } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { generateContract } from "../api/codegen.mjs";

const nodeModules = fileURLToPath(new URL("../node_modules/", import.meta.url));
const noteSchema = { $ref: "#/components/schemas/Note" };
const note = { title: "First note" };
const problem = { type: "about:blank", title: "Invalid note", status: 400, detail: "Check the note." };

function fixture() {
  return {
    openapi: "3.1.0",
    info: { title: "Test notes", version: "1.0.0" },
    security: [],
    paths: {
      "/api/v1/notes/{tenantId}": {
        parameters: [
          { in: "path", name: "tenantId", required: true, schema: { type: "string", minLength: 1 } },
        ],
        post: {
          operationId: "createNote",
          summary: "Create a note",
          parameters: [
            { in: "query", name: "draft", schema: { type: "boolean" } },
            { in: "query", name: "limit", schema: { type: "integer", minimum: 1 } },
            { in: "header", name: "X-Revision", required: true, schema: { type: "integer" } },
          ],
          requestBody: { required: true, content: { "application/json": { schema: noteSchema, example: note } } },
          responses: {
            201: { description: "Created", content: { "application/json": { schema: noteSchema, example: note } } },
            400: { $ref: "#/components/responses/Problem" },
          },
        },
        delete: { operationId: "deleteNote", summary: "Remove a note", responses: { 204: { description: "Deleted" } } },
      },
    },
    components: {
      schemas: {
        Note: {
          type: "object", additionalProperties: false, required: ["title"],
          properties: { title: { type: "string", minLength: 1, maxLength: 80 } },
        },
        Problem: {
          type: "object", required: ["type", "title", "status", "detail"],
          properties: {
            type: { type: "string", format: "uri-reference" },
            title: { type: "string" },
            status: { type: "integer" },
            detail: { type: "string" },
          },
        },
      },
      responses: {
        Problem: {
          description: "Invalid request",
          content: { "application/problem+json": { schema: { $ref: "#/components/schemas/Problem" }, example: problem } },
        },
      },
    },
  };
}

async function writeArtifacts(context) {
  const artifacts = await generateContract(fixture());
  const directory = mkdtempSync(join(nodeModules, ".api-codegen-"));
  context.after(() => rmSync(directory, { recursive: true, force: true }));
  for (const [file, contents] of Object.entries(artifacts)) writeFileSync(join(directory, file), contents);
  return directory;
}

function readModule(directory, file) {
  return import(pathToFileURL(join(directory, file)).href);
}

function options() {
  return { path: { tenantId: "team / one" }, query: { draft: false, limit: 2 }, headers: { "X-Revision": 3 }, body: note };
}

it("generates deterministic artifacts for types, validation and Fetch", async () => {
  const artifacts = await generateContract(fixture());
  assert.deepEqual(Object.keys(artifacts).sort(), ["client.d.mts", "client.mjs", "types.d.ts", "validators.d.mts", "validators.mjs"]);
  assert.deepEqual(artifacts, await generateContract(fixture()));
});

it("validates request fields and documented success, problem and empty responses", async (context) => {
  const directory = await writeArtifacts(context);
  const { validateRequest, validateResponse } = await readModule(directory, "validators.mjs");
  assert.equal(validateRequest("createNote", "path", { tenantId: "team-1" }), true);
  assert.equal(validateRequest("createNote", "path", undefined), false);
  assert.equal(validateRequest("createNote", "query", { limit: "2" }), false);
  assert.equal(validateRequest("createNote", "query", undefined), true);
  assert.equal(validateRequest("createNote", "header", { "X-Revision": 2 }), true);
  assert.equal(validateRequest("createNote", "body", { title: "First note", hidden: true }), false);
  assert.equal(validateRequest("createNote", "body", Object.create(note)), false);
  assert.equal(validateRequest("missing", "query", undefined), false);
  assert.equal(validateResponse("createNote", 201, note), true);
  assert.equal(validateResponse("createNote", 400, problem), true);
  assert.equal(validateResponse("createNote", 400, { ...problem, type: "not a URI" }), false);
  assert.equal(validateResponse("createNote", 401, problem), false);
  assert.equal(validateResponse("deleteNote", 204, undefined), true);
  assert.equal(validateResponse("deleteNote", 204, null), false);
});

it("rejects invalid documented JSON examples with their operation and status", async () => {
  const document = fixture();
  document.components.responses.Problem.content["application/problem+json"].example = { ...problem, status: 403 };
  await assert.rejects(generateContract(document), /400.*example|example.*400/iu);
});

it("serializes validated path, query, header and body inputs before invoking Fetch", async (context) => {
  const directory = await writeArtifacts(context);
  const { createClient } = await readModule(directory, "client.mjs");
  let received;
  const client = createClient({
    baseUrl: "https://notes.example.test/",
    fetch: async (target, init) => {
      received = { target, init };
      return Response.json(note, { status: 201 });
    },
  });
  const signal = new AbortController().signal;
  assert.deepEqual(await client.createNote({ ...options(), signal }), note);
  assert.equal(String(received.target), "https://notes.example.test/api/v1/notes/team%20%2F%20one?draft=false&limit=2");
  assert.equal(received.init.method, "POST");
  assert.equal(received.init.signal, signal);
  assert.equal(received.init.credentials, "same-origin");
  assert.equal(new Headers(received.init.headers).get("x-revision"), "3");
  assert.equal(new Headers(received.init.headers).get("content-type"), "application/json");
  assert.equal(received.init.body, '{"title":"First note"}');
  await assert.rejects(client.createNote({ ...options(), query: { limit: "2" } }), /invalid.*query/iu);
});

it("throws validated API failures and rejects malformed error or success bodies", async (context) => {
  const directory = await writeArtifacts(context);
  const { createClient, ApiResponseError } = await readModule(directory, "client.mjs");
  let response = Response.json(problem, { status: 400, headers: { "content-type": "application/problem+json; charset=UTF-8" } });
  const client = createClient({ fetch: async () => response });
  await assert.rejects(client.createNote(options()), (error) => {
    assert.ok(error instanceof ApiResponseError);
    assert.equal(error.status, 400);
    assert.deepEqual(error.body, problem);
    return true;
  });
  response = Response.json({ ...problem, status: 401 }, { status: 400, headers: { "content-type": "application/problem+json" } });
  await assert.rejects(client.createNote(options()), /invalid.*response/iu);
  response = Response.json(problem, { status: 400 });
  await assert.rejects(client.createNote(options()), /invalid.*content.type/iu);
  response = new Response("broken JSON", { status: 201, headers: { "content-type": "application/json" } });
  await assert.rejects(client.createNote(options()), /invalid.*response/iu);
  response = new Response(null, { status: 204 });
  assert.equal(await client.deleteNote({ path: { tenantId: "team-1" } }), undefined);
});

it("types generated methods from OpenAPI instead of exposing an untyped fetch surface", async (context) => {
  const directory = await writeArtifacts(context);
  writeFileSync(join(directory, "consumer.mts"), `
import { createClient } from "./client.mjs";
const client = createClient();
const saved: { title: string } = await client.createNote({
  path: { tenantId: "team-1" }, headers: { "X-Revision": 1 }, query: { draft: true }, body: { title: "First note" },
});
const empty: void = await client.deleteNote({ path: { tenantId: "team-1" } });
// @ts-expect-error a required header is missing
await client.createNote({ path: { tenantId: "team-1" }, body: { title: "First note" } });
// @ts-expect-error query drafts must be boolean
await client.createNote({ path: { tenantId: "team-1" }, headers: { "X-Revision": 1 }, query: { draft: "true" }, body: { title: "First note" } });
`);
  const result = spawnSync(process.execPath, [join(nodeModules, "typescript/bin/tsc"), "--noEmit", "--strict",
    "--module", "NodeNext", "--target", "ES2023", "--skipLibCheck", "consumer.mts"], { cwd: directory, encoding: "utf8" });
  assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
});
