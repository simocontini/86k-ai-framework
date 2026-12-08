import type { SessionUser } from "../domain/access.ts";

/** Host-only cookie read by the Notes HTTP boundary. Use Secure, HttpOnly, SameSite and Path=/ when issuing it. */
export const SESSION_COOKIE_NAME = "__Host-session";
const COOKIE_PREFIX = `${SESSION_COOKIE_NAME}=`;
const TOKEN_FORMAT = /^[A-Za-z0-9_-]{43}$/;

/** The current identity and lifetime of a server-side session. */
export interface SessionRecord {
  user: SessionUser;
  /** Expiration time in Unix epoch milliseconds. */
  expiresAt: number;
  revoked: boolean;
}

/** Looks up a session by the token's lowercase SHA-256 hex digest. */
export type SessionLookup = (tokenHash: string) => Promise<SessionRecord | null>;

function readSessionToken(headers: Headers): string | null {
  const cookies = headers.get("cookie")?.split(";") ?? [];
  const matches = cookies.map((cookie) => cookie.trim()).filter((cookie) => cookie.startsWith(COOKIE_PREFIX));
  if (matches.length !== 1) return null;
  const token = matches[0]?.slice(COOKIE_PREFIX.length);
  return token && TOKEN_FORMAT.test(token) ? token : null;
}

async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** Resolves the session cookie to an active user using a trusted server-side store (SEC-6). */
export async function authenticateSession(headers: Headers, findSessionByTokenHash: SessionLookup): Promise<SessionUser | null> {
  const token = readSessionToken(headers);
  if (token === null) return null;

  const session = await findSessionByTokenHash(await hashToken(token));
  if (session === null || session.revoked !== false || !Number.isFinite(session.expiresAt)) return null;
  return session.expiresAt > Date.now() ? session.user : null;
}
