/**
 * Fetches and validates a successful JSON response from the API.
 * @param path API path, e.g. /api/tenants/tenant-1/notes
 * @param validate guard for the response schema
 * @returns parsed body
 */
export async function getJson<Body>(path: string, validate: (body: unknown) => body is Body): Promise<Body> {
  const response = await fetch(path, { credentials: "same-origin" });
  if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
  const body: unknown = await response.json();
  if (!validate(body)) throw new Error("Invalid API response");
  return body;
}
