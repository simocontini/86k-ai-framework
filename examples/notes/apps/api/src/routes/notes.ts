/**
 * HTTP adapters for the Notes operations in packages/api-spec/openapi.yaml (ARC-3).
 */
import type { Note } from "../domain/note.ts";
import { toErrorResponse, type HttpRequest, type HttpResponse } from "../middleware/http.ts";
import type { NoteInput, NoteService } from "../services/note-service.ts";

type TenantParams = { tenantId: string };
type NoteParams = TenantParams & { noteId: string };

/** Builds the handlers keyed by OpenAPI operation ID. */
export function createNoteRoutes(service: NoteService) {
  return {
    async listNotes(request: HttpRequest<unknown, TenantParams>): Promise<HttpResponse<{ items: Note[] }>> {
      try {
        const items = await service.listNotes(request.user, request.params.tenantId);
        return { status: 200, body: { items } };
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
