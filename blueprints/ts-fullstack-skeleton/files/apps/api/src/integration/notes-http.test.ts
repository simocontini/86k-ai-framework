import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { describe, it } from "node:test";
import type { SessionUser } from "../domain/access.ts";
import type { SessionRecord } from "../lib/session.ts";
import { createInMemoryNoteRepository } from "../repositories/note-repository.ts";
import { createNotesHttpHandler } from "../routes/notes-http.ts";
import { createNoteService } from "../services/note-service.ts";

const ORIGIN = "https://notes.example.test";
const COLLECTION = "/api/tenants/tenant-1/notes";
const RESOURCE = `${COLLECTION}/draft`;
const VIEWER: SessionUser = { id: "viewer-1", role: "viewer", tenantIds: ["tenant-1"] };
const EDITOR: SessionUser = { ...VIEWER, id: "editor-1", role: "editor" };
const ADMIN: SessionUser = { ...VIEWER, id: "admin-1", role: "admin" };
const NOTE = { id: "draft", tenantId: "tenant-1", title: "First draft" };
const OTHER_NOTE = { id: "draft", tenantId: "tenant-2", title: "Second tenant draft" };

function buildBoundary(user: SessionUser = EDITOR, sessionOverrides: Partial<SessionRecord> = {}) {
  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const session: SessionRecord = { user, expiresAt: Date.now() + 60_000, revoked: false, ...sessionOverrides };
  const repository = createInMemoryNoteRepository([NOTE, OTHER_NOTE]);
  const service = createNoteService({ repository, generateId: () => "new-note" });
  const handle = createNotesHttpHandler({
    service,
    findSessionByTokenHash: async (hash) => hash === tokenHash ? session : null,
  });

  function signedRequest(path: string, init?: RequestInit): Promise<Response> {
    const headers = new Headers(init?.headers);
    headers.set("Cookie", `preferences=compact; __Host-session=${token}`);
    return handle(new Request(`${ORIGIN}${path}`, { ...init, headers }));
  }

  return { handle, signedRequest };
}

function jsonWrite(method: "POST" | "PUT", body: object): RequestInit {
  return { method, headers: { "Content-Type": "application/json; charset=utf-8", Origin: ORIGIN }, body: JSON.stringify(body) };
}

void describe("notes HTTP boundary", () => {
  void it("requires a session", async () => {
    const response = await buildBoundary().handle(new Request(`${ORIGIN}${COLLECTION}`));
    assert.equal(response.status, 401);
    assert.equal(response.headers.get("cache-control"), "no-store");
    const body = await response.json();
    assert.equal(body.code, "unauthorized");
  });

  void it("rejects an unknown session", async () => {
    const token = randomBytes(32).toString("base64url");
    const headers = { Cookie: `__Host-session=${token}` };
    const response = await buildBoundary().handle(new Request(`${ORIGIN}${COLLECTION}`, { headers }));
    assert.equal(response.status, 401);
  });

  void it("rejects an expired session", async () => {
    const response = await buildBoundary(EDITOR, { expiresAt: 0 }).signedRequest(COLLECTION);
    assert.equal(response.status, 401);
  });

  void it("rejects a revoked session", async () => {
    const response = await buildBoundary(EDITOR, { revoked: true }).signedRequest(COLLECTION);
    assert.equal(response.status, 401);
  });

  void it("denies writes by a viewer", async () => {
    const { signedRequest } = buildBoundary(VIEWER);
    const response = await signedRequest(COLLECTION, jsonWrite("POST", { title: "Draft" }));
    assert.equal(response.status, 403);
    const body = await response.json();
    assert.equal(body.code, "forbidden");
  });

  void it("denies deletion by an editor", async () => {
    const response = await buildBoundary(EDITOR).signedRequest(RESOURCE, { method: "DELETE" });
    assert.equal(response.status, 403);
  });

  void it("denies an admin access to a note in an unassigned tenant", async () => {
    const response = await buildBoundary(ADMIN).signedRequest("/api/tenants/tenant-2/notes/draft");
    assert.equal(response.status, 403);
    const body = await response.json();
    assert.equal(body.code, "forbidden");
  });

  void it("lists notes for the viewer's tenant", async () => {
    const response = await buildBoundary(VIEWER).signedRequest(COLLECTION);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.deepEqual(await response.json(), { items: [NOTE] });
  });

  void it("gets the note within the requested tenant", async () => {
    const response = await buildBoundary(VIEWER).signedRequest(RESOURCE);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), NOTE);
  });

  void it("decodes the encoded path identifiers", async () => {
    const response = await buildBoundary(VIEWER).signedRequest("/api/tenants/%74enant-1/notes/dr%61ft");
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), NOTE);
  });

  void it("creates a note from the JSON DTO", async () => {
    const response = await buildBoundary().signedRequest(COLLECTION, jsonWrite("POST", { title: " New note " }));
    assert.equal(response.status, 201);
    assert.deepEqual(await response.json(), { id: "new-note", tenantId: "tenant-1", title: "New note" });
  });

  void it("updates the selected note title", async () => {
    const response = await buildBoundary().signedRequest(RESOURCE, jsonWrite("PUT", { title: "Revision" }));
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ...NOTE, title: "Revision" });
  });

  void it("returns an empty 204 for an admin deleting a note", async () => {
    const { signedRequest } = buildBoundary(ADMIN);
    const response = await signedRequest(RESOURCE, { method: "DELETE" });
    assert.equal(response.status, 204);
    assert.equal(await response.text(), "");
    assert.equal((await signedRequest(RESOURCE)).status, 404);
  });

  void it("rejects fields outside the write DTO", async () => {
    const { signedRequest } = buildBoundary();
    const response = await signedRequest(COLLECTION, jsonWrite("POST", { title: "Draft", tags: [] }));
    assert.equal(response.status, 400);
    const body = await response.json();
    assert.equal(body.code, "validation_failed");
    assert.deepEqual(await (await signedRequest(COLLECTION)).json(), { items: [NOTE] });
  });

  void it("rejects invalid JSON", async () => {
    const response = await buildBoundary().signedRequest(COLLECTION, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: "{",
    });
    assert.equal(response.status, 400);
  });

  void it("requires the contract media type for writes", async () => {
    const response = await buildBoundary().signedRequest(COLLECTION, {
      method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ title: "Draft" }),
    });
    assert.equal(response.status, 400);
  });

  void it("denies a write from an unrelated origin", async () => {
    const response = await buildBoundary().signedRequest(COLLECTION, {
      method: "POST", headers: { "Content-Type": "application/json", Origin: "https://other.example.test" },
      body: JSON.stringify({ title: "Draft" }),
    });
    assert.equal(response.status, 403);
  });

  void it("does not dispatch unlisted methods", async () => {
    const response = await buildBoundary().signedRequest(COLLECTION, { method: "PUT" });
    assert.equal(response.status, 405);
    assert.equal(response.headers.get("allow"), "GET, POST");
  });

  void it("rejects a malformed path identifier", async () => {
    const response = await buildBoundary().signedRequest(`${COLLECTION}/%zz`);
    assert.equal(response.status, 400);
  });

  void it("returns 404 for paths outside Notes", async () => {
    const response = await buildBoundary().signedRequest("/api/other");
    assert.equal(response.status, 404);
  });
});
