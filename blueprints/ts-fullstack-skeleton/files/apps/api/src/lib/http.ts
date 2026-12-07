/**
 * Framework-neutral HTTP shapes and the common error envelope (API-4). The app wiring adapts
 * Express/Fastify/Hono requests to `HttpRequest` after authentication and schema validation.
 */
import type { SessionUser } from "../domain/access.ts";
import { DomainError, type DomainErrorCode } from "../domain/errors.ts";

export interface HttpRequest<Body = unknown> {
  user: SessionUser;
  params: Record<string, string>;
  body: Body;
}

export interface ErrorBody {
  code: DomainErrorCode | "internal_error";
  message: string;
  details?: readonly { path: string; message: string }[];
}

export interface HttpResponse<Body = unknown> {
  status: number;
  body: Body | ErrorBody;
}

const STATUS_BY_CODE: Record<DomainErrorCode, number> = { validation_failed: 400, forbidden: 403, not_found: 404, conflict: 409 };

/**
 * Maps an error to the error envelope; unexpected errors never leak details (SEC-10).
 * @param error thrown value
 * @returns HTTP response with the envelope
 */
export function toErrorResponse(error: unknown): HttpResponse<never> {
  if (error instanceof DomainError) {
    return { status: STATUS_BY_CODE[error.code], body: { code: error.code, message: error.message, details: error.details } };
  }
  return { status: 500, body: { code: "internal_error", message: "Unexpected error. Try again or contact support." } };
}
