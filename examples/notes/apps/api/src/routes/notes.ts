/**
 * HTTP adapters for the Notes operations in packages/api-spec/openapi.yaml (ARC-3).
 */
import type { Note } from "../domain/note.d.ts";
import { toErrorResponse, type HttpRequest, type HttpResponse } from "../middleware/http.ts";
import type { NoteInput, NoteService } from "../services/note-service.ts";

import { encodeCursor } from "./note-pagination.ts";

type TenantParams = { tenantId: string };
type NoteParams = TenantParams & { noteId: string };

/** Builds the handlers keyed by OpenAPI operation ID. */
export function createNoteRoutes(service: NoteService) {
  return {
    async listNotes(request: HttpRequest<unknown, TenantParams>, page: { afterId: string; limit: number }): Promise<HttpResponse<{ items: Note[]; nextCursor?: string }>> {
      try {
        const tenantId = request.params.tenantId;
        const notes = await service.listNotes(request.user, tenantId, page);
        const items = notes.slice(0, page.limit);
        const last = items.at(-1);
        const continuation = notes.length > items.length && last ? { nextCursor: encodeCursor(tenantId, last.id) } : {};
        return { status: 200, body: { items, ...continuation } };
      } catch (error) {
        return toErrorResponse(error);
      }
    },
    async getNote(request: HttpRequest<unknown, NoteParams>): Promise<HttpResponse<Note>> {
      try {
        const note = await service.getNote(request.user, request.params.tenantId, request.params.noteId);
        return { status: 200, body: note };
      } catch (error) {
        return toErrorResponse(error);
      }
    },
    async createNote(request: HttpRequest<NoteInput, TenantParams>): Promise<HttpResponse<Note>> {
      try {
        const note = await service.createNote(request.user, request.params.tenantId, request.body);
        return { status: 201, body: note };
      } catch (error) {
        return toErrorResponse(error);
      }
    },
    async updateNote(request: HttpRequest<NoteInput, NoteParams>): Promise<HttpResponse<Note>> {
      try {
        const note = await service.updateNote(request.user, request.params.tenantId, request.params.noteId, request.body);
        return { status: 200, body: note };
      } catch (error) {
        return toErrorResponse(error);
      }
    },
    async deleteNote(request: HttpRequest<unknown, NoteParams>): Promise<HttpResponse<never>> {
      try {
        await service.deleteNote(request.user, request.params.tenantId, request.params.noteId);
        return { status: 204 };
      } catch (error) {
        return toErrorResponse(error);
      }
    },
  };
}
