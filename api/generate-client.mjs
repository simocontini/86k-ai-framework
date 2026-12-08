import { readFileSync } from "node:fs";

const runtimeFile = new URL("./generate-client-runtime.mjs", import.meta.url);
const parameterSections = [["path", "path"], ["query", "query"], ["header", "headers"]];

function requestOptions(operation, operationType) {
  const fields = [];
  for (const [section, option] of parameterSections) {
    const fieldsInSection = operation.parameters.filter((parameter) => parameter.in === section);
    if (fieldsInSection.length === 0) continue;
    fields.push({
      option,
      required: fieldsInSection.some((parameter) => parameter.required),
      type: `NonNullable<${operationType}["parameters"]["${section}"]>`,
    });
  }
  if (operation.requestBody) {
    fields.push({
      option: "body",
      required: operation.requestBody.required,
      type: `NonNullable<${operationType}["requestBody"]>["content"][${JSON.stringify(operation.requestBody.mediaType)}]`,
    });
  }
  return [...fields, { option: "signal", required: false, type: "AbortSignal" }];
}

function successType(operation, operationType) {
  const success = operation.responses.filter(({ status }) => status >= 200 && status < 300);
  return [...new Set(success.map(({ status, mediaType }) => (
    mediaType ? `${operationType}["responses"][${status}]["content"][${JSON.stringify(mediaType)}]` : "void"
  )))].join(" | ") || "never";
}

function renderMethod(operation) {
  const name = JSON.stringify(operation.id);
  const operationType = `operations[${name}]`;
  const fields = requestOptions(operation, operationType);
  const optional = fields.some(({ required }) => required) ? "" : "?";
  const options = fields.map(({ option, required, type }) => `    ${option}${required ? "" : "?"}: ${type};`);
  return [`  ${name}(options${optional}: {`, ...options, `  }): Promise<${successType(operation, operationType)}>;`].join("\n");
}

function renderDeclarations(operations) {
  return `import type { operations } from "./types.js";

export interface ClientOptions {
  baseUrl?: string | URL;
  fetch?: typeof globalThis.fetch;
}

export class ApiResponseError extends Error {
  constructor(status: number, body: unknown);
  readonly status: number;
  readonly body: unknown;
}

export interface Client {
${operations.map(renderMethod).join("\n")}
}

/** Creates the validated Fetch client for the OpenAPI operations. */
export function createClient(options?: ClientOptions): Client;
`;
}

function operationMetadata(operation) {
  return {
    id: operation.id,
    method: operation.method.toUpperCase(),
    path: operation.path,
    requestMedia: operation.requestBody?.mediaType ?? null,
    responses: Object.fromEntries(operation.responses.map(({ status, mediaType }) => [status, mediaType ?? null])),
  };
}

/** Emits the Fetch implementation and its contract-derived TypeScript declarations. */
export function generateClient(operations) {
  const metadata = JSON.stringify(operations.map(operationMetadata), null, 2);
  const runtime = readFileSync(runtimeFile, "utf8").trimEnd();
  const implementation = `import { validateRequest, validateResponse } from "./validators.mjs";

${runtime.replace("export function bindClient", "function bindClient")}

const operations = ${metadata};

/** Creates the validated Fetch client for the OpenAPI operations. */
export function createClient(options) {
  return bindClient(operations, { validateRequest, validateResponse }, options);
}
`;
  return { "client.mjs": implementation, "client.d.mts": renderDeclarations(operations) };
}
