/**
 * Pure tenant and role rules for Notes (ARC-9, SEC-2).
 */

/** Roles for operations within an assigned tenant. */
export type Role = "viewer" | "editor" | "admin";

/** Verified session identity and its tenant memberships. */
export interface SessionUser {
  id: string;
  role: Role;
  tenantIds: readonly string[];
}

/** Access level needed by each Notes operation. */
export type NoteAction = "read" | "write" | "delete";

const ROLES_BY_ACTION: Record<NoteAction, readonly Role[]> = {
  read: ["viewer", "editor", "admin"],
  write: ["editor", "admin"],
  delete: ["admin"],
};

/**
 * Grants access when both the tenant membership and role allow the action.
 */
export function canAccessNotes(user: SessionUser, tenantId: string, action: NoteAction): boolean {
  return user.tenantIds.includes(tenantId) && ROLES_BY_ACTION[action].includes(user.role);
}
