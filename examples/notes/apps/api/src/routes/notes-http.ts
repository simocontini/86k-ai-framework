import { parseNoteInput } from "../../../../packages/contracts/src/notes-schema.ts";
import { canAccessNotes, type NoteAction, type SessionUser } from "../domain/access.ts";
import { DomainError } from "../domain/errors.ts";
import { toErrorResponse, type HttpRequest, type HttpResponse } from "../middleware/http.ts";
import { authenticateSession, type SessionLookup } from "../middleware/session.ts";
import type { NoteInput, NoteService } from "../services/note-service.ts";
import { createNoteRoutes } from "./notes.ts";

type TenantParams = { tenantId: string };
type NoteParams = TenantParams & { noteId: string };
type Operation<Params extends TenantParams> = {
  action: NoteAction;
  handle: (request: Request, user: SessionUser, params: Params) => Promise<HttpResponse>;
};

const NOTES_PATH = /^\/api\/tenants\/([^/]+)\/notes(?:\/([^/]+))?$/;

function toWebResponse(response: HttpResponse, headers: HeadersInit = {}): Response {
  const responseHeaders = new Headers(headers);
  responseHeaders.set("Cache-Control", "no-store");
  const init = { status: response.status, headers: responseHeaders };
  return response.status === 204 ? new Response(null, init) : Response.json(response.body, init);
}

function decodePathId(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    throw new DomainError("validation_failed", "Invalid note path");
  }
}

async function readNoteInput(request: Request): Promise<NoteInput | null> {
  const contentType = request.headers.get("content-type")?.split(";", 1)[0]?.trim().toLowerCase();
  if (contentType !== "application/json") return null;

  let value: unknown;
  try {
    value = await request.json();
  } catch {
    return null;
  }
  return parseNoteInput(value);
}

function withoutBody<Params extends TenantParams>(
  action: "read" | "delete",
  handler: (request: HttpRequest<unknown, Params>) => Promise<HttpResponse>,
): Operation<Params> {
  return { action, handle: (_request, user, params) => handler({ user, params, body: undefined }) };
}

function withNoteInput<Params extends TenantParams>(
  handler: (request: HttpRequest<NoteInput, Params>) => Promise<HttpResponse>,
): Operation<Params> {
  return {
    action: "write",
    async handle(request, user, params) {
      const body = await readNoteInput(request);
      if (body === null) throw new DomainError("validation_failed", "Invalid note");
      return handler({ user, params, body });
    },
  };
}

function isCrossOriginWrite(request: Request, action: NoteAction): boolean {
  if (action === "read") return false;
  const origin = request.headers.get("origin");
  return origin !== null && origin !== new URL(request.url).origin;
}

async function handleOperation<Params extends TenantParams>(
  request: Request,
  operations: ReadonlyMap<string, Operation<Params>>,
  params: Params,
  findSessionByTokenHash: SessionLookup,
): Promise<Response> {
  const operation = operations.get(request.method);
  if (!operation) {
    return toWebResponse(
      { status: 405, body: { code: "method_not_allowed", message: "Method not allowed" } },
      { Allow: [...operations.keys()].join(", ") },
    );
  }

  const user = await authenticateSession(request.headers, findSessionByTokenHash);
  if (user === null) {
    return toWebResponse({ status: 401, body: { code: "unauthorized", message: "A valid session is required" } });
  }
  if (!canAccessNotes(user, params.tenantId, operation.action) || isCrossOriginWrite(request, operation.action)) {
    throw new DomainError("forbidden", "You cannot access these notes");
  }
  return toWebResponse(await operation.handle(request, user, params));
}

/** Builds the Web Request/Response boundary for the Notes paths in OpenAPI. */
export function createNotesHttpHandler(
  { service, findSessionByTokenHash }: { service: NoteService; findSessionByTokenHash: SessionLookup },
): (request: Request) => Promise<Response> {
  const routes = createNoteRoutes(service);
  const collection = new Map<string, Operation<TenantParams>>([
    ["GET", withoutBody("read", routes.listNotes)],
    ["POST", withNoteInput(routes.createNote)],
  ]);
  const resource = new Map<string, Operation<NoteParams>>([
    ["GET", withoutBody("read", routes.getNote)],
    ["PUT", withNoteInput(routes.updateNote)],
    ["DELETE", withoutBody("delete", routes.deleteNote)],
  ]);

  return async (request) => {
    try {
      const match = NOTES_PATH.exec(new URL(request.url).pathname);
      if (!match?.[1]) throw new DomainError("not_found", "Note path not found");
      const tenantId = decodePathId(match[1]);
      if (!match[2]) return await handleOperation(request, collection, { tenantId }, findSessionByTokenHash);
      const noteId = decodePathId(match[2]);
      return await handleOperation(request, resource, { tenantId, noteId }, findSessionByTokenHash);
    } catch (error) {
      return toWebResponse(toErrorResponse(error));
    }
  };
}
