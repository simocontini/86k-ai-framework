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

/** Common API error envelope. */
export interface ErrorBody {
  code: DomainErrorCode | "unauthorized" | "method_not_allowed" | "internal_error";
  message: string;
  details?: readonly { path: string; message: string }[];
}

const STATUS_BY_CODE = { validation_failed: 400, forbidden: 403, not_found: 404, conflict: 409 } as const satisfies Record<DomainErrorCode, number>;

/** Response with a JSON body or an empty 204. */
export type HttpResponse<Body = unknown> =
  | { status: 200 | 201; body: Body }
  | { status: 204 }
  | { status: (typeof STATUS_BY_CODE)[DomainErrorCode] | 401 | 405 | 500; body: ErrorBody };

/**
 * Maps an error to the error envelope; unexpected errors never leak details (SEC-10).
 * @param error thrown value
 * @returns HTTP response with the envelope
 */
export function toErrorResponse(error: unknown): HttpResponse<never> {
  if (error instanceof DomainError) {
    const body: ErrorBody = { code: error.code, message: error.message };
    if (error.details.length > 0) body.details = error.details;
    return { status: STATUS_BY_CODE[error.code], body };
  }
  return { status: 500, body: { code: "internal_error", message: "Unexpected error. Try again or contact support." } };
}
