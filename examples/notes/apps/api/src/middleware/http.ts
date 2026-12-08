/**
 * Framework-neutral HTTP shapes and the common error envelope (API-4). App wiring adapts
 * incoming requests to `HttpRequest` after authentication and schema validation.
 */
import type { SessionUser } from "../domain/access.ts";
import { DomainError, type DomainErrorCode } from "../domain/errors.ts";

/** Authenticated request with typed contract parameters and body. */
export interface HttpRequest<Body = unknown, Params extends Record<string, string> = Record<string, string>> {
  user: SessionUser;
  params: Params;
  body: Body;
}

const PROBLEMS = {
  validation_failed: [400, "Invalid request"],
  unauthorized: [401, "Unauthorized"],
  forbidden: [403, "Forbidden"],
  not_found: [404, "Not found"],
  method_not_allowed: [405, "Method not allowed"],
  conflict: [409, "Conflict"],
  internal_error: [500, "Internal server error"],
} as const satisfies Record<DomainErrorCode | "unauthorized" | "method_not_allowed" | "internal_error", readonly [number, string]>;

type ProblemCode = keyof typeof PROBLEMS;
type Status = (typeof PROBLEMS)[ProblemCode][0];
type FieldError = { path: string; message: string };
type ProblemResponse = { status: Status; body: { type: string; title: string; status: Status; detail: string; errors?: readonly FieldError[] } };

/** A successful JSON response, an empty 204, or RFC 9457 Problem Details. */
export type HttpResponse<Body = unknown> =
  | { status: 200 | 201; body: Body }
  | { status: 204 }
  | ProblemResponse;

/** Creates the public Problem Details body, with matching transport and body statuses. */
export function problem(code: ProblemCode, detail: string, errors: readonly FieldError[] = []): ProblemResponse {
  const [status, title] = PROBLEMS[code];
  return { status, body: { type: `urn:keel:notes:${code}`, title, status, detail, ...(errors.length > 0 ? { errors } : {}) } };
}

/** Maps known failures and redacts unexpected errors at the HTTP boundary (SEC-10). */
export function toErrorResponse(error: unknown): HttpResponse<never> {
  if (error instanceof DomainError) return problem(error.code, error.message, error.details);
  return problem("internal_error", "Unexpected error. Try again or contact support.");
}
