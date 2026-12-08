// Generated from openapi.yaml by pnpm run codegen.
export type NonEmptyString = string;
export type NoteTitle = string;
export type NoteInput = { "title": NoteTitle; };
export type Note = { "id": NonEmptyString; "tenantId": NonEmptyString; "title": NoteTitle; };
export type NoteList = { "items": Array<Note>; };
export type Error = { "code": string; "message": string; "details"?: Array<{ "path": string; "message": string; }>; };

export function isNoteInput(value: unknown): value is NoteInput;
export function isNoteList(value: unknown): value is NoteList;
