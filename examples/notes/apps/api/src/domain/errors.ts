/**
 * Expected failures of use cases, mapped to the API error envelope by the HTTP layer (ERR-1, API-4).
 */

/** Stable error codes returned to API clients. */
export type DomainErrorCode = "validation_failed" | "forbidden" | "not_found" | "conflict";

/** Expected failure with optional details about individual fields. */
export class DomainError extends Error {
  readonly code: DomainErrorCode;
  readonly details: readonly { path: string; message: string }[];

  constructor(code: DomainErrorCode, message: string, details: readonly { path: string; message: string }[] = []) {
    super(message);
    this.name = "DomainError";
    this.code = code;
    this.details = details;
  }
}
