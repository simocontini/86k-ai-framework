/** A documented, validated HTTP failure returned by the API. */
export class ApiResponseError extends Error {
  constructor(status, body) {
    super(`API request failed with status ${status}`);
    this.name = "ApiResponseError";
    this.status = status;
    this.body = body;
  }
}

function parseBaseUrl(baseUrl) {
  if (baseUrl === undefined || baseUrl === "") return "";
  const url = new URL(baseUrl);
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new TypeError("The API base URL must be an HTTP(S) URL with no credentials, query or fragment");
  }
  return url.href.replace(/\/+$/u, "");
}

function requestTarget(baseUrl, route, { path = {}, query = {} }) {
  const pathname = route.replace(/\{([^{}]+)\}/gu, (_match, key) => encodeURIComponent(String(path[key])));
  const segments = pathname.split("/");
  if (segments.includes(".") || segments.includes("..")) throw new TypeError("Invalid API path segment");
  const search = new URLSearchParams();
  for (const [name, value] of Object.entries(query)) {
    if (value !== undefined) search.append(name, String(value));
  }
  return `${baseUrl}${pathname}${search.size ? `?${search}` : ""}`;
}

function requestHeaders(fields, mediaType) {
  const headers = new Headers();
  for (const [key, value] of Object.entries(fields ?? {})) {
    if (value !== undefined) headers.set(key, String(value));
  }
  if (mediaType) headers.set("content-type", mediaType);
  return headers;
}

function requireValidRequest(operation, options, validateRequest) {
  const body = options.body === undefined ? undefined : JSON.stringify(options.body);
  if (options.body !== undefined && body === undefined) throw new TypeError(`Invalid API body for ${operation}`);
  const fields = {
    path: options.path,
    query: options.query,
    header: options.headers,
    body: body === undefined ? undefined : JSON.parse(body),
  };
  for (const [section, value] of Object.entries(fields)) {
    if (!validateRequest(operation, section, value)) throw new TypeError(`Invalid API ${section} for ${operation}`);
  }
  return body;
}

async function readResponseBody(response, mediaType, failure) {
  if (mediaType === null) {
    if (await response.text() !== "") throw failure();
    return undefined;
  }
  const actual = response.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase();
  if (actual !== mediaType) throw new TypeError(`Invalid API content type for response ${response.status}`);
  try {
    return await response.json();
  } catch (cause) {
    throw failure(cause);
  }
}

async function requireValidResponse(operation, response, validateResponse) {
  const failure = (cause) => new TypeError(`Invalid API response for ${operation.id} (HTTP ${response.status})`, { cause });
  if (!Object.hasOwn(operation.responses, response.status)) throw failure();
  const body = await readResponseBody(response, operation.responses[response.status], failure);
  if (!validateResponse(operation.id, response.status, body)) throw failure();
  if (!response.ok) throw new ApiResponseError(response.status, body);
  return body;
}

/** Binds Fetch and request/response validation to the generated operation metadata. */
export function bindClient(operations, validators, { baseUrl, fetch: fetchImplementation } = {}) {
  const base = parseBaseUrl(baseUrl);
  const request = fetchImplementation ?? ((target, init) => globalThis.fetch(target, init));
  return Object.fromEntries(operations.map((operation) => [operation.id, async (options = {}) => {
    const body = requireValidRequest(operation.id, options, validators.validateRequest);
    const target = requestTarget(base, operation.path, options);
    const response = await request(target, {
      body,
      credentials: "same-origin",
      headers: requestHeaders(options.headers, body === undefined ? undefined : operation.requestMedia),
      method: operation.method,
      signal: options.signal,
    });
    return requireValidResponse(operation, response, validators.validateResponse);
  }]));
}
