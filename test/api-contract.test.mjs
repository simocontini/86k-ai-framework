import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseContract, validateContract } from "../api/contract.mjs";

const shipment = { type: "string", maxLength: 80 };
const problem = {
  type: "object",
  required: ["type", "title", "status", "detail"],
  properties: { type: { type: "string" }, title: { type: "string" }, status: { type: "integer" }, detail: { type: "string" } },
};
const good = { description: "Found", content: { "application/json": { schema: shipment, example: "shipment-1" } } };
const bad = {
  description: "Missing",
  content: {
    "application/problem+json": {
      schema: { $ref: "#/components/schemas/Problem" },
      examples: { notFound: { $ref: "#/components/examples/NotFound" } },
    },
  },
};
const itemPath = "/api/v2/shipments/{shipmentId}";
const listPath = "/api/v2/shipments";

/** Supplies an independent valid contract for one test. */
function contract() {
  return structuredClone({
    openapi: "3.1.0",
    info: { title: "Shipping", version: "2.1.0" },
    security: [{ Token: [] }],
    paths: {
      [itemPath]: {
        parameters: [{ $ref: "#/components/parameters/Shipment" }],
        get: {
          operationId: "getShipment", summary: "Look up a shipment",
          responses: { 200: good, 404: { $ref: "#/components/responses/Missing" } },
        },
      },
    },
    components: {
      securitySchemes: { Token: { type: "http", scheme: "bearer" } },
      parameters: { Shipment: { name: "shipmentId", in: "path", required: true, schema: shipment } },
      schemas: { Problem: problem },
      responses: { Missing: bad },
      examples: { NotFound: { value: { type: "about:blank", title: "Not Found", status: 404, detail: "Shipment not found" } } },
    },
  });
}

/** Supplies a cursor-based list operation using a bounded response array. */
function listOperation() {
  return {
    operationId: "listShipments",
    summary: "List shipments",
    security: [],
    parameters: [
      { name: "cursor", in: "query", schema: { type: "string", maxLength: 100 } },
      { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 25 } },
    ],
    responses: {
      200: {
        description: "Shipments page",
        content: {
          "application/json": {
            schema: { type: "object", required: ["items"], properties: { items: { type: "array", items: shipment, maxItems: 25 } } },
            example: { items: [] },
          },
        },
      },
    },
  };
}

describe("offline OpenAPI profile", () => {
  it("parses strict YAML and normalizes references, bindings, and examples", () => {
    const raw = contract();
    const model = validateContract(parseContract(JSON.stringify(raw)));
    const [operation] = model.operations;
    assert.equal(operation.id, "getShipment");
    assert.equal(operation.method, "get");
    assert.equal(operation.path, itemPath);
    assert.deepEqual(operation.parameters, [{ name: "shipmentId", in: "path", required: true, schema: shipment }]);
    assert.equal(operation.responses[1].status, 404);
    assert.equal(operation.responses[1].mediaType, "application/problem+json");
    assert.equal(operation.responses[1].examples[0].value.status, 404);
  });

  it("rejects duplicate YAML keys, aliases, and non-mapping documents", () => {
    assert.throws(() => parseContract("openapi: 3.1.0\nopenapi: 3.1.1"), /unique|duplicate/i);
    assert.throws(() => parseContract("a: &source {foo: true}\nb: *source"), /alias/i);
    assert.throws(() => parseContract("- value"), /object|mapping/i);
  });

  it("enforces OpenAPI 3.1, strict semver and versioned plural resource paths", () => {
    const raw = contract();
    raw.openapi = "3.0.3";
    assert.throws(() => validateContract(raw), /3\.1/);
    raw.openapi = "3.1.1";
    raw.info.version = "02.1.0";
    assert.throws(() => validateContract(raw), /version.*semver/i);
    raw.info.version = "0.2.0-rc.1+build.2";
    assert.equal(validateContract(raw).operations.length, 1);
    raw.info.version = "0.3.0";
    assert.throws(() => validateContract(raw), /\/api\/v3/);
    raw.info.version = "2.1.0";
    raw.paths["/api/v2/shipment/{shipmentId}"] = raw.paths[itemPath];
    assert.throws(() => validateContract(raw), /plural/i);
  });

  it("rejects unresolved, external and dynamic references before generation", () => {
    const raw = contract();
    raw.components.schemas.Unused = { $ref: "https://example.invalid/schemas/shipment" };
    assert.throws(() => validateContract(raw), /local.*reference/i);
    raw.components.schemas.Unused = { $ref: "#/components/schemas/Missing" };
    assert.throws(() => validateContract(raw), /Unknown OpenAPI reference/i);
    raw.components.schemas.Unused = { $dynamicRef: "#resource" };
    assert.throws(() => validateContract(raw), /\$dynamicRef/);
  });

  it("resolves escaped internal pointers and detects component reference cycles", () => {
    const raw = contract();
    raw.components.examples["a/b~c"] = { value: "shipment-2" };
    const media = raw.paths[itemPath].get.responses[200].content["application/json"];
    delete media.example;
    media.examples = { named: { $ref: "#/components/examples/a~1b~0c" } };
    assert.equal(validateContract(raw).operations[0].responses[0].examples[0].value, "shipment-2");
    raw.components.parameters.Shipment = { $ref: "#/components/parameters/Shipment" };
    assert.throws(() => validateContract(raw), /cyclic.*reference/i);
  });

  it("requires explicit security, honors public overrides, and rejects undeclared schemes", () => {
    const raw = contract();
    delete raw.security;
    const get = raw.paths[itemPath].get;
    assert.throws(() => validateContract(raw), /security/i);
    get.security = [];
    assert.equal(validateContract(raw).operations.length, 1);
    get.security = [{ Unknown: [] }];
    assert.throws(() => validateContract(raw), /Unknown.*security/i);
  });

  it("requires unique verb-first operation IDs and summaries", () => {
    const raw = contract();
    const get = raw.paths[itemPath].get;
    get.operationId = "shipmentGet";
    assert.throws(() => validateContract(raw), /verb-first/i);
    get.operationId = "getShipment";
    raw.paths[itemPath].put = { ...get };
    assert.throws(() => validateContract(raw), /duplicate.*getShipment/i);
    delete raw.paths[itemPath].put;
    get.summary = " ";
    assert.throws(() => validateContract(raw), /summary/i);
  });

  it("matches required scalar path parameters and merges operation overrides", () => {
    const raw = contract();
    const get = raw.paths[itemPath].get;
    get.parameters = [{ name: "shipmentId", in: "path", required: true, schema: { type: "integer" } }];
    assert.equal(validateContract(raw).operations[0].parameters[0].schema.type, "integer");
    get.parameters[0].required = false;
    assert.throws(() => validateContract(raw), /required.*shipmentId|shipmentId.*required/i);
    get.parameters = [{ name: "filter", in: "query", schema: { type: "array", items: shipment } }];
    assert.throws(() => validateContract(raw), /scalar/i);
    get.parameters = [{ name: "unknownId", in: "path", required: true, schema: shipment }];
    assert.throws(() => validateContract(raw), /unknownId/);
  });

  it("requires numeric success statuses, documented JSON and empty 204 responses", () => {
    const raw = contract();
    const get = raw.paths[itemPath].get;
    delete get.responses[200];
    assert.throws(() => validateContract(raw), /2xx/i);
    get.responses[204] = { description: "Empty" };
    assert.equal(validateContract(raw).operations[0].responses[0].mediaType, undefined);
    get.responses[204] = good;
    assert.throws(() => validateContract(raw), /204.*content/i);
    get.responses[204] = { description: "Empty" };
    get.responses.default = good;
    assert.throws(() => validateContract(raw), /exact.*status/i);
    delete get.responses.default;
    get.responses[200] = { ...good, content: { "application/json": { schema: shipment } } };
    assert.throws(() => validateContract(raw), /example/i);
  });

  it("checks Problem Details media, schema and the example status", () => {
    const raw = contract();
    raw.components.responses.Missing.content = good.content;
    assert.throws(() => validateContract(raw), /application\/problem\+json/);
    raw.components.responses.Missing = structuredClone(bad);
    raw.components.schemas.Problem.required = ["title", "status", "detail"];
    assert.throws(() => validateContract(raw), /require.*type/i);
    raw.components.schemas.Problem.required.unshift("type");
    raw.components.examples.NotFound.value.status = 400;
    assert.throws(() => validateContract(raw), /example.*404/i);
  });

  it("requires cursor and limit query parameters and bounded items for list operations", () => {
    const raw = contract();
    const list = listOperation();
    raw.paths[listPath] = { get: list };
    assert.equal(validateContract(raw).operations.at(-1).id, "listShipments");
    list.parameters[0].name = "after";
    assert.throws(() => validateContract(raw), /cursor/i);
    list.parameters[0].name = "cursor";
    list.responses[200].content["application/json"].schema.properties.items.maxItems = 26;
    assert.throws(() => validateContract(raw), /maxItems/i);
  });

  it("requires an idempotency header only for mutations declaring the policy", () => {
    const raw = contract();
    const base = raw.paths[itemPath].get;
    const post = { ...base, operationId: "createShipment", "x-keel-idempotent": true };
    raw.paths[itemPath].post = post;
    assert.throws(() => validateContract(raw), /Idempotency-Key/i);
    post.parameters = [{ name: "idempotency-key", in: "header", required: true, schema: shipment }];
    assert.equal(validateContract(raw).operations.at(-1).id, "createShipment");
    delete post["x-keel-idempotent"];
    assert.throws(() => validateContract(raw), /x-keel-idempotent/i);
    post.parameters[0].required = false;
    assert.equal(validateContract(raw).operations.length, 2);
  });
});
