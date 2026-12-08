import { validateRequest } from "../../../../packages/contracts/src/generated/validators.mjs";
import { DomainError } from "../domain/errors.ts";

function invalidPage(): DomainError {
  return new DomainError("validation_failed", "Invalid note path or query");
}

/** Encodes an opaque tenant-specific continuation point for a returned page. */
export function encodeCursor(tenantId: string, noteId: string): string {
  return Buffer.from(JSON.stringify([tenantId, noteId])).toString("base64url");
}

function afterIdFor(tenantId: string, token: string): string {
  try {
    const value: unknown = JSON.parse(Buffer.from(token, "base64url").toString("utf8"));
    if (Array.isArray(value) && value.length === 2 && value[0] === tenantId && typeof value[1] === "string" &&
        value[1].length > 0 && encodeCursor(tenantId, value[1]) === token) return value[1];
  } catch {
    // All unreadable cursors use the same public validation error.
  }
  throw invalidPage();
}

/** Parses query strings, validates the generated query contract and resolves the continuation. */
export function parsePage(params: URLSearchParams, tenantId: string): { afterId: string; limit: number } {
  const query: { limit?: number; cursor?: string } = {};
  for (const [name, value] of params) {
    if (Object.hasOwn(query, name)) throw invalidPage();
    if (name === "limit" && /^\d+$/.test(value)) query.limit = Number(value);
    else if (name === "cursor") query.cursor = value;
    else throw invalidPage();
  }
  if (!validateRequest("listNotes", "query", query)) throw invalidPage();
  return { limit: query.limit ?? 20, afterId: query.cursor === undefined ? "" : afterIdFor(tenantId, query.cursor) };
}
