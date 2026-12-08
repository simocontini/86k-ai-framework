/** Route inventory from the registrations used by the running HTTP boundary. */
import fs from "node:fs";
import path from "node:path";

export const ROUTE_REPORT = ".framework/routes.json";

const HTTP_METHOD = /^(get|post|put|patch|delete|head|options|trace)$/;

/**
 * Writes a fresh inventory from the real router at integration test time.
 * @param {string} cwd consumer repository root
 * @param {{method: string, path: string, operationId: string}[]} routes registered operations
 * @returns {void}
 */
export function writeRouteManifest(cwd, routes) {
  const output = path.join(cwd, ROUTE_REPORT);
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, `${JSON.stringify({ routes }, null, 2)}\n`);
}

/** Indexes method and exact path separately from operation ID, so aliases cannot hide duplicates. */
function indexRoutes(routes, source, errors) {
  const map = new Map();
  for (const route of routes) {
    const method = typeof route?.method === "string" ? route.method.toLowerCase() : "";
    const operationId = route?.operationId;
    if (!HTTP_METHOD.test(method) || typeof route.path !== "string" || !route.path.startsWith("/") || typeof operationId !== "string" || !operationId) {
      errors.push(`${source} has an invalid registration; provide method, path and operationId.`);
      continue;
    }
    const key = `${method.toUpperCase()} ${route.path}`;
    if (map.has(key)) errors.push(`${source} registers ${key} more than once.`);
    map.set(key, operationId);
  }
  return map;
}

/**
 * Compares actual registrations with all contracted operations in both directions.
 * @param {{method: string, path: string, id: string}[]} operations canonical OpenAPI operations
 * @param {{routes: object[]}} report output from the router
 * @returns {string[]} parity violations
 */
export function compareRouteManifest(operations, report) {
  if (!Array.isArray(report?.routes)) return ["The route report must contain a routes array."];
  const errors = [];
  const expected = new Map(operations.map(({ method, path: routePath, id }) => [`${method.toUpperCase()} ${routePath}`, id]));
  const actual = indexRoutes(report.routes, "The backend", errors);
  for (const [key, operationId] of expected) {
    if (!actual.has(key)) errors.push(`${key} is in OpenAPI but is not registered by the backend.`);
    else if (actual.get(key) !== operationId) errors.push(`${key} uses operationId '${actual.get(key)}'; OpenAPI declares '${operationId}'.`);
  }
  for (const key of actual.keys()) {
    if (!expected.has(key)) errors.push(`${key} is registered by the backend but is missing from OpenAPI.`);
  }
  return errors;
}
