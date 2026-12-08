import Ajv2020 from "ajv/dist/2020.js";
import standaloneCode from "ajv/dist/standalone/index.js";
import addFormats from "ajv-formats";

const schemaId = "https://contract.keel.invalid/schema";
const schemaPrefix = "#/components/schemas/";
const sections = ["path", "query", "header"];
const helpers = new Set([
  "ajv/dist/runtime/equal", "ajv/dist/runtime/ucs2length", "ajv-formats/dist/formats",
]);

function rewriteReferences(schema) {
  return JSON.parse(JSON.stringify(schema, (key, value) => {
    if (key !== "$ref" || typeof value !== "string" || !value.startsWith(schemaPrefix)) return value;
    return `${schemaId}#/$defs/${value.slice(schemaPrefix.length)}`;
  }));
}

function createValidatorCompiler(document) {
  const ajv = new Ajv2020({ code: { esm: true, source: true, lines: true }, ownProperties: true, strictTypes: false });
  addFormats(ajv);
  ajv.addVocabulary(["example", "externalDocs", "xml", "discriminator"]);
  ajv.addSchema({ $id: schemaId, $defs: rewriteReferences(document.components?.schemas ?? {}) });
  const validators = {};
  const bySchema = new Map();

  return {
    add(schema, label, examples = []) {
      const key = JSON.stringify(schema);
      const name = bySchema.get(key) ?? `check${bySchema.size}`;
      const ref = `${schemaId}/${name}`;
      try {
        if (!bySchema.has(key)) {
          ajv.addSchema(rewriteReferences(schema), ref);
          bySchema.set(key, name);
        }
        const validate = ajv.getSchema(ref);
        for (const example of examples) {
          if (!validate(example.value)) throw new Error(`${example.label}: invalid example (${ajv.errorsText(validate.errors)})`);
        }
      } catch (error) {
        throw new Error(`${label}: ${error.message}`, { cause: error });
      }
      validators[name] = ref;
      return name;
    },
    print() {
      return standaloneCode(ajv, validators);
    },
  };
}

function parameterRule(compiler, operation, section) {
  const parameters = operation.parameters.filter((parameter) => parameter.in === section);
  const required = parameters.filter((parameter) => parameter.required).map((parameter) => parameter.name);
  const properties = Object.fromEntries(parameters.map(({ name, schema }) => [name, schema]));
  const schema = { type: "object", additionalProperties: false, properties, required };
  return `[${required.length > 0}, ${compiler.add(schema, `${operation.id}: ${section} parameters`)}]`;
}

function requestRules(compiler, operation) {
  const rules = sections.map((section) => `${section}: ${parameterRule(compiler, operation, section)}`);
  const body = operation.requestBody;
  const validate = body ? compiler.add(body.schema, `${operation.id}: request body`, body.examples) : "null";
  return `{ ${[...rules, `body: [${body?.required === true}, ${validate}]`].join(", ")} }`;
}

function responseRules(compiler, operation) {
  const rules = operation.responses.map(({ status, schema, examples }) => {
    const rule = status >= 400 ? { allOf: [schema, { type: "object", properties: { status: { const: status } } }] } : schema;
    const validate = rule === undefined ? "null" : compiler.add(rule, `${operation.id}: response ${status}`, examples);
    return `[${status}, ${validate}]`;
  });
  return `new Map([${rules.join(", ")}])`;
}

function importRuntimeHelpers(source) {
  const imports = new Map();
  const esm = source.replace(/\brequire\("([^"]+)"\)/gu, (_reference, dependency) => {
    if (!helpers.has(dependency)) throw new Error(`Unsupported standalone validator dependency: ${dependency}`);
    if (!imports.has(dependency)) imports.set(dependency, `helper${imports.size}`);
    return imports.get(dependency);
  });
  if (/\brequire\(/u.test(esm)) throw new Error("Unsupported standalone validator dependency");
  return [...Array.from(imports, ([dependency, name]) => `import ${name} from "${dependency}.js";`), esm.trimEnd()].join("\n");
}

const declarations = `/** Validates one request section for a documented operation. */
export function validateRequest(operationId: string, section: "path" | "query" | "header" | "body", payload: unknown): boolean;
/** Validates the payload for an exact, documented response status. */
export function validateResponse(operationId: string, status: number, payload: unknown): boolean;
`;

const publicValidators = `/** Validates one request section for a documented operation. */
export function validateRequest(operationId, section, payload) {
  const request = rules.get(operationId)?.request;
  if (!request || !Object.hasOwn(request, section)) return false;
  const [required, check] = request[section];
  if (payload === undefined) return !required;
  return check !== null && check(payload);
}

/** Validates the payload for an exact, documented response status. */
export function validateResponse(operationId, status, payload) {
  const check = rules.get(operationId)?.responses.get(status);
  if (check === undefined) return false;
  if (check === null) return payload === undefined;
  return check(payload);
}`;

/** Compiles the operation schemas, validates examples and emits executable ES modules. */
export function generateValidators(document, operations) {
  const compiler = createValidatorCompiler(document);
  const rows = operations.map((operation) => {
    const request = requestRules(compiler, operation);
    const responses = responseRules(compiler, operation);
    return `  [${JSON.stringify(operation.id)}, { request: ${request}, responses: ${responses} }],`;
  });
  const implementation = `${importRuntimeHelpers(compiler.print())}\n\nconst rules = new Map([\n${rows.join("\n")}\n]);\n\n${publicValidators}`;
  return { "validators.mjs": implementation, "validators.d.mts": declarations };
}
