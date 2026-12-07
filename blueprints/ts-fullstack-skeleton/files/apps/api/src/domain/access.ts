/**
 * Authorization rules (pure). Deny by default (SEC-2).
 */

export type Role = "admin" | "consultant" | "company";

export interface SessionUser {
  id: string;
  role: Role;
  /** Companies the user may access; ignored for admins. */
  companyIds: readonly string[];
}

/**
 * Decides whether a user may read data of a company.
 * @param user authenticated user
 * @param companyId company owning the data
 * @returns true only when access is explicitly granted
 */
export function canAccessCompany(user: SessionUser, companyId: string): boolean {
  if (user.role === "admin") return true;
  return user.companyIds.includes(companyId);
}
