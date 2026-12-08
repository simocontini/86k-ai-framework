import { isNoteInput } from "./generated/notes-contract.mjs";

/** Validates the request body and constructs the fields accepted by note writes. */
export function parseNoteInput(value: unknown): { title: string } | null {
  return isNoteInput(value) ? { title: value.title } : null;
}
