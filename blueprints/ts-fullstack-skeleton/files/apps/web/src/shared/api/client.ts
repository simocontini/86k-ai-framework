/**
 * Minimal API client. Replace with the client generated from packages/api-spec (API-1) once codegen
 * is configured; hooks must not change when that happens.
 */

/**
 * Fetches JSON from the API and throws on non-2xx responses.
 * @param path API path, e.g. /api/companies/c1/employees
 * @returns parsed body
 */
export async function getJson<Body>(path: string): Promise<Body> {
  const response = await fetch(path, { credentials: "same-origin" });
  if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
  return (await response.json()) as Body;
}
