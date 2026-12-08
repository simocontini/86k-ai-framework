import { mkdirSync, writeFileSync } from "node:fs";
import { createInMemoryNoteRepository } from "../apps/api/src/repositories/note-repository.ts";
import { createNotesHttpHandler } from "../apps/api/src/routes/notes-http.ts";
import { createNoteService } from "../apps/api/src/services/note-service.ts";

const output = new URL("../.framework/", import.meta.url);
const service = createNoteService({ repository: createInMemoryNoteRepository(), generateId: () => crypto.randomUUID() });
const handler = createNotesHttpHandler({ service, findSessionByTokenHash: async () => null });
mkdirSync(output, { recursive: true });
writeFileSync(new URL("routes.json", output), JSON.stringify({ routes: handler.routes }, null, 2) + "\n");
