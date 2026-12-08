import Ajv2020 from "ajv/dist/2020.js";
import standaloneCode from "ajv/dist/standalone/index.js";

const schemaId = "https://example.invalid/notes-contract";
const schemaPrefix = "#/components/schemas/";
const schemaDefs = `${schemaId}#/$defs/`;
const methods = new Set(["get", "post", "put", "patch", "delete", "options", "head", "trace"]);
const guardTypes = { isNoteInput: "NoteInput", isNoteList: "NoteList" };
const generatedHeader = "// Generated from openapi.yaml by pnpm run codegen.\n";

function resolveComponent(spec, entry) {
  if (!entry?.$ref) return entry;
  const [, group, name] = /^#\/components\/([^/]+)\/([^/]+)$/u.exec(entry.$ref) ?? [];
  const referenced = spec.components?.[group]?.[name];
  if (!referenced) throw new Error(`Unknown OpenAPI reference ${entry.$ref}`);
  return referenced;
}

function validateExamples(spec, ajv, content, label) {
  const media = content?.["application/json"];
  if (!media) return;
  const examples = media.examples
    ? Object.values(media.examples).map((example) => resolveComponent(spec, example).value)
    : [media.example];
  if (examples.length === 0 || examples.includes(undefined)) {
    throw new Error(`${label}: provide an application/json example`);
  }
  const validate = ajv.compile(convertSchemaRefs(media.schema));
  for (const example of examples) {
    if (!validate(example)) throw new Error(`${label}: invalid example (${ajv.errorsText(validate.errors)})`);
  }
}

function convertSchemaRefs(schema) {
  return JSON.parse(JSON.stringify(schema, (key, value) => {
    if (key !== "$ref") return value;
    if (!value.startsWith(schemaPrefix)) throw new Error(`Unsupported schema reference ${value}`);
    return `${schemaDefs}${value.slice(schemaPrefix.length)}`;
  }));
}

function validateOperationExamples(spec, ajv, operation, label) {
  const request = resolveComponent(spec, operation.requestBody);
  validateExamples(spec, ajv, request?.content, `${label} request`);
  for (const [status, response] of Object.entries(operation.responses)) {
    validateExamples(spec, ajv, resolveComponent(spec, response).content, `${label} ${status}`);
  }
}

function validatePathExamples(spec, ajv) {
  for (const [path, pathItem] of Object.entries(spec.paths)) {
    for (const [method, operation] of Object.entries(pathItem)) {
      if (methods.has(method)) validateOperationExamples(spec, ajv, operation, `${method.toUpperCase()} ${path}`);
    }
  }
}

function renderObject({ properties, required = [] }) {
  const fields = Object.entries(properties).map(([field, schema]) => {
    const optional = required.includes(field) ? "" : "?";
    return `${JSON.stringify(field)}${optional}: ${renderType(schema)};`;
  });
  return `{ ${fields.join(" ")} }`;
}

function renderType(schema) {
  if (schema.$ref?.startsWith(schemaPrefix)) return schema.$ref.slice(schemaPrefix.length);
  switch (schema.type) {
    case "string": return "string";
    case "array": return `Array<${renderType(schema.items)}>`;
    case "object": return renderObject(schema);
    default: throw new Error(`Unsupported Notes schema type: ${schema.type}`);
  }
}

/** Validates the JSON examples and generates the Notes validators and their TypeScript declarations. */
export function compileContract(spec) {
  const schemas = spec.components.schemas;
  const ajv = new Ajv2020({ code: { source: true, esm: true, lines: true }, ownProperties: true });
  ajv.addSchema({ $id: schemaId, $defs: convertSchemaRefs(schemas) });
  validatePathExamples(spec, ajv);

  const guards = Object.entries(guardTypes);
  const refs = Object.fromEntries(guards.map(([guard, name]) => [guard, `${schemaDefs}${name}`]));
  const runtime = standaloneCode(ajv, refs);
  if (/\brequire\(/u.test(runtime)) throw new Error("Notes validators must be self-contained ES modules");

  const types = Object.entries(schemas).map(([name, schema]) => `export type ${name} = ${renderType(schema)};`);
  const declarations = guards.map(([guard, type]) => `export function ${guard}(value: unknown): value is ${type};`);
  return {
    "notes-contract.mjs": `${generatedHeader}${runtime.trimEnd()}\n`,
    "notes-contract.d.mts": `${generatedHeader}${[...types, "", ...declarations].join("\n")}\n`,
  };
}
