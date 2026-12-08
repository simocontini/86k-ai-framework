/**
 * Normalizes a note title using the domain rule shared by both apps (ARC-1).
 * @returns the trimmed title, or null when it contains only whitespace
 */
export function normalizeNoteTitle(title: string): string | null {
  return title.trim() || null;
}
