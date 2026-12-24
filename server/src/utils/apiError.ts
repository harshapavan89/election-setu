/** Error codes and their HTTP status, exactly as docs/API-CONTRACT.md lists. */
export const ERROR_STATUS = {
  VALIDATION_ERROR: 400,
  UNAUTHENTICATED: 401,
  TOKEN_EXPIRED: 401,
  SUBSCRIPTION_REQUIRED: 402,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  ACCOUNT_LOCKED: 423,
  PAYLOAD_TOO_LARGE: 413,
  UNSUPPORTED_MEDIA_TYPE: 415,
  RATE_LIMITED: 429,
  INTERNAL_ERROR: 500,
} as const;

export type ErrorCode = keyof typeof ERROR_STATUS;

/**
 * Every failure the API means to return is one of these. `message` is written
 * for the person using the app; anything a developer needs goes to the log
 * against the request id, never into the response.
 */
export class ApiError extends Error {
  readonly status: number;

  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly fields?: Record<string, string>,
    readonly meta?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = ERROR_STATUS[code];
  }

  static unauthenticated(message = "Please sign in to continue.") {
    return new ApiError("UNAUTHENTICATED", message);
  }

  static forbidden(message = "You do not have access to this.") {
    return new ApiError("FORBIDDEN", message);
  }

  static notFound(message = "We could not find that.") {
    return new ApiError("NOT_FOUND", message);
  }

  static conflict(message: string, fields?: Record<string, string>) {
    return new ApiError("CONFLICT", message, fields);
  }

  static validation(message: string, fields?: Record<string, string>) {
    return new ApiError("VALIDATION_ERROR", message, fields);
  }
}
