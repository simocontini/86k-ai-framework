/** Offline validation and normalized operations for the Keel OpenAPI profile. */
import { parseDocument } from "yaml";

const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(?:0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+[0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*)?$/u;
const METHODS = new Set(["get", "post", "put", "patch", "delete", "options"]);
const VERBS = new Set([
  "accept", "activate", "add", "adjust", "approve", "archive", "assign", "attach", "authenticate", "authorize",
  "begin", "calculate", "cancel", "check", "close", "compare", "complete", "confirm", "convert", "copy", "count",
  "create", "deactivate", "delete", "detach", "disable", "download", "enable", "execute", "export", "fetch", "find",
  "generate", "get", "grant", "import", "invite", "issue", "list", "lock", "login", "logout", "merge", "move", "notify",
  "open", "patch", "pause", "preview", "process", "publish", "read", "reconcile", "refresh", "register", "reject",
  "remove", "rename", "reopen", "replace", "resend", "reset", "resolve", "restore", "resume", "retry", "revoke", "rotate",
  "run", "save", "schedule", "search", "send", "set", "share", "sign", "start", "stop", "submit", "subscribe", "sync",
  "test", "transfer", "unassign", "unlock", "unpublish", "unsubscribe", "update", "upload", "validate", "verify",
]);
const IRREGULAR_PLURALS = new Set(["children", "data", "feet", "fish", "geese", "media", "men", "mice", "people", "sheep", "teeth", "women"]);
const PATH_FIELD = /^\{([a-z][a-zA-Z0-9]*)\}$/u;
const RESOURCE = /^[a-z][a-z0-9]*(?:-[a-z][a-z0-9]*)*$/u;
const PARAMETER_STYLES = { path: "simple", query: "form", header: "simple" };
const SCALARS = new Set(["string", "integer", "number", "boolean"]);
const JSON_MEDIA = "application/json";
const PROBLEM_MEDIA = "application/problem+json";
const PROBLEM_FIELDS = { type: "string", title: "string", status: "integer", detail: "string" };
const UNSUPPORTED_KEYS = new Set(["__proto__", "$id", "$dynamicRef", "$recursiveRef", "externalValue"]);

/** @typedef {{label: string, value: unknown}} Example */
/** @typedef {{mediaType: string, schema: Record<string, unknown>, examples: Example[]}} Media */
/** @typedef {{name: string, in: string, required: boolean, schema: Record<string, unknown>}} Parameter */
/** @typedef {{status: number, mediaType?: string, schema?: Record<string, unknown>, examples: Example[]}} Response */
/** @typedef {{id: string, method: string, path: string, parameters: Parameter[], requestBody?: Media & {required: boolean}, responses: Response[]}} Operation */

/** Reports a location-specific profile violation. */
function fail(label, reason) {
  throw new Error(`${label}: ${reason}`);
}

/** Checks for an ordinary JSON mapping. */
function record(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  return [Object.prototype, null].includes(Object.getPrototypeOf(value));
}

/** Requires a JSON mapping before reading its fields. */
function mapping(value, label) {
  if (!record(value)) fail(label, "expected an object");
  return value;
}

/** Validates the scalar JSON value types supported by the profile. */
function jsonScalar(value) {
  return value === null || typeof value === "string" || typeof value === "boolean" || Number.isFinite(value);
}

/**
 * Parses YAML or JSON without duplicate keys, aliases or custom tags.
 * @param {string} source OpenAPI document text
 * @returns {Record<string, unknown>} parsed OpenAPI document
 */
export function parseContract(source) {
  const parsed = parseDocument(source, { uniqueKeys: true, merge: false });
  const diagnostics = [...parsed.errors, ...parsed.warnings];
  if (diagnostics.length > 0) fail("OpenAPI document", diagnostics.map(({ message }) => message).join("\n"));
  return mapping(parsed.toJS({ maxAliasCount: 0 }), "OpenAPI document");
}

/** Resolves a local RFC 6901 pointer using only the document's own properties. */
function referenceTarget(document, reference, label) {
  if (typeof reference !== "string" || !reference.startsWith("#/")) fail(label, "use a local JSON Pointer reference beginning with #/");
  let pointer;
  try {
    pointer = decodeURIComponent(reference.slice(2));
  } catch {
    fail(label, `invalid OpenAPI reference '${reference}'`);
  }
  let target = document;
  for (const token of pointer.split("/")) {
    if (/~(?![01])/u.test(token)) fail(label, `invalid OpenAPI reference '${reference}'`);
    const key = token.replaceAll("~1", "/").replaceAll("~0", "~");
    if (target === null || typeof target !== "object" || !Object.hasOwn(target, key)) fail(label, `Unknown OpenAPI reference '${reference}'`);
    target = target[key];
  }
  return target;
}

/**
 * Follows a Reference Object through local pointers, rejecting cycles in the chain.
 * @param {Record<string, unknown>} document original OpenAPI document
 * @param {unknown} entry Reference Object or already-resolved value
 * @param {string} [label] diagnostic location
 * @returns {unknown} resolved entry
 */
export function resolveReference(document, entry, label = "OpenAPI document") {
  const seen = new Set();
  let resolved = entry;
  while (record(resolved) && Object.hasOwn(resolved, "$ref")) {
    if (seen.has(resolved)) fail(label, `cyclic OpenAPI reference '${resolved.$ref}'`);
    seen.add(resolved);
    resolved = referenceTarget(document, resolved.$ref, label);
  }
  return resolved;
}

/** Checks every structural object for references or features that need external resolution. */
function checkDocumentTree(document, value, label, ancestors = new Set()) {
  if (jsonScalar(value)) return;
  if (!(record(value) || Array.isArray(value)) || ancestors.has(value)) fail(label, "expected finite JSON data without cycles");
  ancestors.add(value);
  for (const [key, nested] of Object.entries(value)) {
    const location = `${label}/${key}`;
    if (UNSUPPORTED_KEYS.has(key)) fail(location, "unsupported in the offline OpenAPI profile");
    if (key === "$ref" || key === "operationRef") referenceTarget(document, nested, location);
    checkDocumentTree(document, nested, location, ancestors);
  }
  ancestors.delete(value);
}

/** Finds the URL version segment and verifies the supported OpenAPI version. */
function apiPrefix(document) {
  if (typeof document.openapi !== "string" || !/^3\.1\.(?:0|[1-9]\d*)$/u.test(document.openapi)) fail("openapi", "expected OpenAPI 3.1");
  const info = mapping(document.info, "info");
  const version = typeof info.version === "string" ? SEMVER.exec(info.version) : null;
  if (!version) fail("info.version", "use strict SemVer");
  return `/api/v${version[1] === "0" ? version[2] : version[1]}`;
}

/** Verifies plural resource segments and obtains unique path placeholders. */
function pathFields(pathname, prefix) {
  if (!pathname.startsWith(`${prefix}/`)) fail(pathname, `start the path with ${prefix}/`);
  const fields = new Set();
  let hasResource = false;
  for (const segment of pathname.slice(prefix.length + 1).split("/")) {
    const field = PATH_FIELD.exec(segment)?.[1];
    if (field && hasResource && !fields.has(field)) {
      fields.add(field);
      hasResource = false;
      continue;
    }
    const noun = segment.split("-").at(-1);
    if (!RESOURCE.test(segment) || !(noun.endsWith("s") || IRREGULAR_PLURALS.has(noun))) {
      fail(pathname, "use plural kebab-case resources and unique camelCase placeholders after a resource");
    }
    hasResource = true;
  }
  return fields;
}

/** Collects schema constraints inherited through local references and allOf. */
function schemaParts(document, schema, visiting = new Set()) {
  if (!record(schema) || visiting.has(schema)) return [];
  const chain = new Set([...visiting, schema]);
  const reference = schema.$ref === undefined ? [] : schemaParts(document, referenceTarget(document, schema.$ref, "schema"), chain);
  const intersections = Array.isArray(schema.allOf) ? schema.allOf.flatMap((part) => schemaParts(document, part, chain)) : [];
  return [...reference, ...intersections, schema];
}

/** Extracts the structural fields needed by the convention checks. */
function schemaShape(document, schema) {
  const parts = schemaParts(document, schema);
  const types = new Set(parts.flatMap(({ type }) => type === undefined ? [] : [type]));
  const type = types.size === 1 ? [...types][0] : undefined;
  const required = new Set(parts.flatMap((part) => Array.isArray(part.required) ? part.required : []));
  const properties = Object.assign({}, ...parts.map((part) => part.properties));
  const smallest = (key) => {
    const values = parts.map((part) => part[key]).filter(Number.isFinite);
    return values.length === 0 ? undefined : Math.min(...values);
  };
  return { type, required, properties, maximum: smallest("maximum"), maxItems: smallest("maxItems") };
}

/** Normalizes one supported scalar parameter. */
function parameterOf(document, entry, label) {
  const parameter = mapping(resolveReference(document, entry, label), label);
  const { name, in: location, required, schema, style, allowReserved } = parameter;
  if (typeof name !== "string" || !name.trim()) fail(label, "parameter needs a name");
  if (!Object.hasOwn(PARAMETER_STYLES, location)) fail(label, `parameter '${name}' must be in path, query, or header`);
  if (style !== undefined && style !== PARAMETER_STYLES[location]) fail(label, `parameter '${name}' uses unsupported ${style} serialization`);
  if (allowReserved === true || parameter.content !== undefined) fail(label, `parameter '${name}' must use simple scalar serialization`);
  if (!SCALARS.has(schemaShape(document, schema).type)) fail(label, `parameter '${name}' needs a scalar schema`);
  if (location === "path" && required !== true) fail(label, `path parameter '${name}' must be required`);
  if (required !== undefined && typeof required !== "boolean") fail(label, `parameter '${name}' requires a boolean required field`);
  return { name, in: location, required: required === true, schema };
}

/** Indexes parameter identities and rejects duplicate declarations at the same level. */
function parameterMap(document, entries, label) {
  const parameters = new Map();
  if (entries === undefined) return parameters;
  if (!Array.isArray(entries)) fail(label, "parameters must be an array");
  for (const entry of entries) {
    const parameter = parameterOf(document, entry, label);
    const name = parameter.in === "header" ? parameter.name.toLowerCase() : parameter.name;
    const key = `${parameter.in}:${name}`;
    if (parameters.has(key)) fail(label, `duplicate parameter '${name}'`);
    parameters.set(key, parameter);
  }
  return parameters;
}

/** Merges path-item declarations with operation overrides and checks the path bindings. */
function operationParameters(document, entries, { inherited, fields }, label) {
  const merged = new Map([...inherited, ...parameterMap(document, entries, label)]);
  for (const name of fields) {
    if (!merged.has(`path:${name}`)) fail(label, `missing required path parameter '${name}'`);
  }
  for (const parameter of merged.values()) {
    if (parameter.in === "path" && !fields.has(parameter.name)) fail(label, `path parameter '${parameter.name}' has no placeholder`);
  }
  return [...merged.values()];
}

/** Finds embedded media examples, following Example Object references. */
function mediaExamples(document, media, label) {
  if (Object.hasOwn(media, "example")) {
    if (media.examples !== undefined) fail(label, "use example or examples, not both");
    return [{ label: `${label} example`, value: media.example }];
  }
  const entries = Object.entries(mapping(media.examples ?? {}, `${label} examples`));
  if (entries.length === 0) fail(label, "provide at least one embedded example");
  return entries.map(([name, entry]) => {
    const location = `${label} example '${name}'`;
    const example = mapping(resolveReference(document, entry, location), location);
    if (!Object.hasOwn(example, "value")) fail(location, "provide an embedded value");
    return { label: location, value: example.value };
  });
}

/** Validates and normalizes one supported JSON Media Type Object. */
function mediaOf(document, content, mediaType, label) {
  const mediaEntries = mapping(content, label);
  if (!Object.hasOwn(mediaEntries, mediaType) || Object.keys(mediaEntries).length !== 1) fail(label, `declare exactly ${mediaType}`);
  const media = mapping(mediaEntries[mediaType], `${label} ${mediaType}`);
  return { mediaType, schema: mapping(media.schema, `${label} schema`), examples: mediaExamples(document, media, label) };
}

/** Normalizes the optional JSON request body. */
function bodyOf(document, request, label) {
  if (request === undefined) return undefined;
  const body = mapping(resolveReference(document, request, label), label);
  if (body.required !== undefined && typeof body.required !== "boolean") fail(label, "required must be a boolean");
  return { required: body.required === true, ...mediaOf(document, body.content, JSON_MEDIA, label) };
}

/** Checks the Problem Details fields and agreement with the HTTP example status. */
function checkProblem(document, media, status, label) {
  const shape = schemaShape(document, media.schema);
  if (shape.type !== "object") fail(label, "Problem Details needs an object schema");
  for (const [field, type] of Object.entries(PROBLEM_FIELDS)) {
    if (!shape.required.has(field) || schemaShape(document, shape.properties[field]).type !== type) {
      fail(label, `Problem Details must require '${field}' with type ${type}`);
    }
  }
  for (const example of media.examples) {
    if (!record(example.value) || example.value.status !== status) fail(example.label, `Problem Details status must be ${status}`);
  }
}

/** Normalizes an exact response status and validates its body convention. */
function responseOf(document, status, entry, label) {
  if (!/^[2-5]\d\d$/u.test(status)) fail(label, "use an exact HTTP response status from 200 to 599");
  const code = Number(status);
  const location = `${label} ${status} response`;
  const response = mapping(resolveReference(document, entry, location), location);
  if ([204, 205, 304].includes(code)) {
    if (response.content !== undefined) fail(location, "omit content for this bodyless status");
    return { status: code, examples: [] };
  }
  const media = mediaOf(document, response.content, code >= 400 ? PROBLEM_MEDIA : JSON_MEDIA, location);
  if (code >= 400) checkProblem(document, media, code, location);
  return { status: code, ...media };
}

/** Requires declared or explicitly public authentication for the operation. */
function checkSecurity(document, operation, label) {
  const security = operation.security === undefined ? document.security : operation.security;
  if (!Array.isArray(security)) fail(label, "declare security requirements or explicitly set security: []");
  const schemes = document.components?.securitySchemes ?? {};
  for (const requirement of security) {
    for (const [name, scopes] of Object.entries(mapping(requirement, `${label} security`))) {
      if (!Object.hasOwn(schemes, name)) fail(label, `Unknown security scheme '${name}'`);
      if (!Array.isArray(scopes) || scopes.some((scope) => typeof scope !== "string")) fail(label, `security scheme '${name}' requires a scopes array`);
    }
  }
}

/** Checks the optional request idempotency policy and its header. */
function checkIdempotency(document, operation, { method, parameters }, label) {
  const policy = operation["x-keel-idempotent"];
  const header = parameters.find((parameter) => parameter.in === "header" && parameter.name.toLowerCase() === "idempotency-key");
  if (policy !== undefined && typeof policy !== "boolean") fail(label, "x-keel-idempotent must be a boolean");
  if (policy !== true) {
    if (header?.required) fail(label, "a required Idempotency-Key needs x-keel-idempotent: true");
    return;
  }
  if (method !== "post" && method !== "patch") fail(label, "x-keel-idempotent applies to POST and PATCH");
  if (!header?.required || schemaShape(document, header.schema).type !== "string") fail(label, "declare a required string Idempotency-Key header");
}

/** Checks that a list declares cursor controls and a bounded page in its successful responses. */
function checkList(document, parameters, success, label) {
  const query = new Map(parameters.filter((parameter) => parameter.in === "query").map(({ name, schema }) => [name, schemaShape(document, schema)]));
  const limit = query.get("limit");
  if (query.get("cursor")?.type !== "string") fail(label, "declare a string cursor query parameter");
  if (limit?.type !== "integer" || !Number.isSafeInteger(limit.maximum) || limit.maximum < 1) {
    fail(label, "declare an integer limit query parameter with a positive maximum");
  }
  for (const response of success) {
    const page = schemaShape(document, response.schema);
    const items = schemaShape(document, page.properties.items);
    if (page.type !== "object" || !page.required.has("items") || items.type !== "array") fail(label, "return a page object with a required items array");
    if (!Number.isSafeInteger(items.maxItems) || items.maxItems < 1 || items.maxItems > limit.maximum) fail(label, "bound items with maxItems at or below the query limit maximum");
  }
}

/** Normalizes an operation with its path, method and effective parameters. */
function operationOf(document, raw, scope) {
  const { method, pathname, fields, inherited } = scope;
  const label = `${method.toUpperCase()} ${pathname}`;
  const operation = mapping(raw, label);
  const { operationId: id, summary } = operation;
  if (typeof id !== "string" || !/^[a-z]+[A-Z][a-zA-Z0-9]*$/u.test(id) || !VERBS.has(/^[a-z]+/u.exec(id)[0])) {
    fail(label, "operationId must be verb-first camelCase");
  }
  if (typeof summary !== "string" || !summary.trim()) fail(label, "provide an operation summary");
  if (operation.callbacks !== undefined) fail(label, "callbacks are outside the generated HTTP profile");
  checkSecurity(document, operation, label);
  const parameters = operationParameters(document, operation.parameters, { inherited, fields }, label);
  if (method === "get" && operation.requestBody !== undefined) fail(label, "Fetch does not support a GET request body");
  const requestBody = bodyOf(document, operation.requestBody, `${label} request`);
  const entries = Object.entries(mapping(operation.responses, `${label} responses`)).filter(([key]) => !key.startsWith("x-"));
  const responses = entries.map(([status, response]) => responseOf(document, status, response, label));
  const success = responses.filter(({ status }) => status >= 200 && status < 300);
  if (success.length === 0) fail(label, "declare at least one 2xx response");
  if (/^list[A-Z]/u.test(id)) checkList(document, parameters, success, label);
  checkIdempotency(document, operation, { method, parameters }, label);
  return { id, method, path: pathname, parameters, requestBody, responses };
}

/** Normalizes all supported methods from a Path Item Object. */
function pathOperations(document, pathname, raw, prefix) {
  const fields = pathFields(pathname, prefix);
  const item = mapping(resolveReference(document, raw, pathname), pathname);
  if (item.head !== undefined || item.trace !== undefined) fail(pathname, "HEAD and TRACE are outside the generated JSON profile");
  const inherited = parameterMap(document, item.parameters, pathname);
  return Object.entries(item).filter(([method]) => METHODS.has(method)).map(([method, operation]) => (
    operationOf(document, operation, { method, pathname, fields, inherited })
  ));
}

/**
 * Validates the offline Keel profile and builds the generator's operation model.
 * @param {Record<string, unknown>} document parsed OpenAPI document
 * @returns {{ document: Record<string, unknown>, operations: Operation[] }}
 */
export function validateContract(document) {
  mapping(document, "OpenAPI document");
  checkDocumentTree(document, document, "OpenAPI document");
  const prefix = apiPrefix(document);
  if (document.webhooks !== undefined) fail("webhooks", "webhooks are outside the generated HTTP profile");
  const entries = Object.entries(mapping(document.paths, "paths")).filter(([pathname]) => !pathname.startsWith("x-"));
  const operations = entries.flatMap(([pathname, item]) => pathOperations(document, pathname, item, prefix));
  if (operations.length === 0) fail("paths", "declare at least one HTTP operation");
  const seen = new Set();
  for (const operation of operations) {
    if (seen.has(operation.id)) fail(operation.path, `duplicate operationId '${operation.id}'`);
    seen.add(operation.id);
  }
  return { document, operations };
}
