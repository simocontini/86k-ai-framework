/**
 * Transport for the reference UI. The generated client from packages/api-spec (API-2)
 * can be wired into the page hook when codegen is configured.
 */

/**
 * Fetches JSON from the API and throws on non-2xx responses.
 * @param path API path, e.g. /api/tenants/tenant-1/notes
 * @returns parsed body
 */
export async function getJson<Body>(path: string): Promise<Body> {
  const response = await fetch(path, { credentials: "same-origin" });
  if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
  return (await response.json()) as Body;
}
