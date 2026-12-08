import type { operations } from "../../../../packages/contracts/src/generated/types.d.ts";
import { validateRequest } from "../../../../packages/contracts/src/generated/validators.mjs";
import { canAccessNotes, type NoteAction, type SessionUser } from "../domain/access.ts";
import { DomainError } from "../domain/errors.ts";
import { problem, toErrorResponse, type HttpResponse } from "../middleware/http.ts";
import { authenticateSession, type SessionLookup } from "../middleware/session.ts";
import type { NoteInput, NoteService } from "../services/note-service.ts";
import { parsePage } from "./note-pagination.ts";
import { createNoteRoutes } from "./notes.ts";

type OperationId = keyof operations;
type Route = { method: string; path: string; operationId: OperationId };
type Params = { tenantId: string; noteId?: string };
type Context = { request: Request; user: SessionUser; params: Params };
type RegisteredRoute = Route & {
  action: NoteAction;
  handle: (context: Context) => Promise<HttpResponse>;
};

const COLLECTION = "/api/v2/tenants/{tenantId}/notes";
const RESOURCE = COLLECTION + "/{noteId}";

function matchPath(template: string, pathname: string): Record<string, string> | undefined {
  const pattern = template.split("/");
  const segments = pathname.split("/");
  if (pattern.length !== segments.length) return undefined;
  const params: Record<string, string> = {};
  for (const [index, part] of pattern.entries()) {
    const segment = segments[index];
    if (segment === undefined) return undefined;
    if (part.startsWith("{") && segment.length > 0) params[part.slice(1, -1)] = segment;
    else if (part !== segment) return undefined;
  }
  return params;
}

function readPath(operation: OperationId, encoded: Record<string, string>): Params {
  let params: Record<string, string>;
  try {
    params = Object.fromEntries(Object.entries(encoded).map(([key, value]) => [key, decodeURIComponent(value)]));
  } catch {
    throw new DomainError("validation_failed", "Invalid note path");
  }
  if (!validateRequest(operation, "path", params) || !params.tenantId) throw new DomainError("validation_failed", "Invalid note path");
  return { tenantId: params.tenantId, ...(params.noteId === undefined ? {} : { noteId: params.noteId }) };
}

function resourceParams({ tenantId, noteId }: Params): { tenantId: string; noteId: string } {
  if (!noteId) throw new DomainError("validation_failed", "Invalid note path");
  return { tenantId, noteId };
}

async function readNoteInput(request: Request, id: "createNote" | "updateNote"): Promise<NoteInput> {
  const media = request.headers.get("content-type")?.split(";", 1)[0]?.trim().toLowerCase();
  if (media === "application/json") {
    const body: unknown = await request.json().catch(() => undefined);
    if (validateRequest(id, "body", body) && typeof body === "object" && body !== null && "title" in body && typeof body.title === "string") {
      return { title: body.title };
    }
  }
  throw new DomainError("validation_failed", "Invalid note");
}

function registerRoutes(service: NoteService): RegisteredRoute[] {
  const routes = createNoteRoutes(service);
  return [
    { method: "GET", path: COLLECTION, operationId: "listNotes", action: "read",
      handle: ({ request, user, params }) => routes.listNotes({ user, params, body: undefined },
        parsePage(new URL(request.url).searchParams, params.tenantId)) },
    { method: "POST", path: COLLECTION, operationId: "createNote", action: "write",
      handle: async ({ request, user, params }) => routes.createNote({ user, params, body: await readNoteInput(request, "createNote") }) },
    { method: "GET", path: RESOURCE, operationId: "getNote", action: "read",
      handle: ({ user, params }) => routes.getNote({ user, params: resourceParams(params), body: undefined }) },
    { method: "PUT", path: RESOURCE, operationId: "updateNote", action: "write",
      handle: async ({ request, user, params }) => routes.updateNote({ user, params: resourceParams(params), body: await readNoteInput(request, "updateNote") }) },
    { method: "DELETE", path: RESOURCE, operationId: "deleteNote", action: "delete",
      handle: ({ user, params }) => routes.deleteNote({ user, params: resourceParams(params), body: undefined }) },
  ];
}

function toWebResponse(response: HttpResponse, headers: HeadersInit = {}): Response {
  const responseHeaders = new Headers(headers);
  responseHeaders.set("Cache-Control", "no-store");
  if (response.status >= 400) responseHeaders.set("Content-Type", "application/problem+json");
  const init = { status: response.status, headers: responseHeaders };
  return response.status === 204 ? new Response(null, init) : Response.json(response.body, init);
}

/** Builds the Notes handler and exposes its registered operations for route-parity tests. */
export function createNotesHttpHandler(
  { service, findSessionByTokenHash }: { service: NoteService; findSessionByTokenHash: SessionLookup },
) {
  const registered = registerRoutes(service);
  const routes = registered.map(({ method, path, operationId }) => ({ method, path, operationId }));

  async function handle(request: Request): Promise<Response> {
    try {
      const url = new URL(request.url);
      const matching = registered.flatMap((route) => {
        const params = matchPath(route.path, url.pathname);
        return params ? [{ route, params }] : [];
      });
      if (matching.length === 0) throw new DomainError("not_found", "Note path not found");
      const selected = matching.find(({ route }) => route.method === request.method);
      if (!selected) return toWebResponse(problem("method_not_allowed", "Method not allowed"), {
        Allow: matching.map(({ route }) => route.method).join(", "),
      });
      const { route } = selected;
      const user = await authenticateSession(request.headers, findSessionByTokenHash);
      if (!user) return toWebResponse(problem("unauthorized", "A valid session is required"));
      const params = readPath(route.operationId, selected.params);
      const origin = request.headers.get("origin");
      const isForeignWrite = route.action !== "read" && origin !== null && origin !== url.origin;
      if (isForeignWrite || !canAccessNotes(user, params.tenantId, route.action)) throw new DomainError("forbidden", "You cannot access these notes");
      return toWebResponse(await route.handle({ request, user, params }));
    } catch (error) {
      return toWebResponse(toErrorResponse(error));
    }
  }
  return Object.assign(handle, { routes });
}
