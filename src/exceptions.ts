export class PostProxyError extends Error {
  statusCode: number;
  response: Record<string, unknown> | null;

  constructor(
    message: string,
    statusCode: number,
    response: Record<string, unknown> | null = null,
  ) {
    super(message);
    this.name = "PostProxyError";
    this.statusCode = statusCode;
    this.response = response;
  }
}

export class AuthenticationError extends PostProxyError {
  constructor(
    message: string,
    response: Record<string, unknown> | null = null,
  ) {
    super(message, 401, response);
    this.name = "AuthenticationError";
  }
}

export class NotFoundError extends PostProxyError {
  constructor(
    message: string,
    response: Record<string, unknown> | null = null,
  ) {
    super(message, 404, response);
    this.name = "NotFoundError";
  }
}

// 409. Raised for a duplicate submission (`response.duplicate_post_id`), a
// backfill that is already running (`response.profile_sync_id`), or a request
// whose `Idempotency-Key` is still in flight.
export class ConflictError extends PostProxyError {
  constructor(
    message: string,
    response: Record<string, unknown> | null = null,
  ) {
    super(message, 409, response);
    this.name = "ConflictError";
  }
}

export class ValidationError extends PostProxyError {
  constructor(
    message: string,
    response: Record<string, unknown> | null = null,
  ) {
    super(message, 422, response);
    this.name = "ValidationError";
  }
}

export class BadRequestError extends PostProxyError {
  constructor(
    message: string,
    response: Record<string, unknown> | null = null,
  ) {
    super(message, 400, response);
    this.name = "BadRequestError";
  }
}

// 403. The account is canceled or past due, or the platform refused the
// action for lack of permission.
export class ForbiddenError extends PostProxyError {
  constructor(
    message: string,
    response: Record<string, unknown> | null = null,
  ) {
    super(message, 403, response);
    this.name = "ForbiddenError";
  }
}

// 429. The platform is rate-limiting; retry after `retryAfter` seconds.
export class RateLimitError extends PostProxyError {
  retryAfter: number | null;

  constructor(
    message: string,
    response: Record<string, unknown> | null = null,
    retryAfter: number | null = null,
  ) {
    super(message, 429, response);
    this.name = "RateLimitError";
    this.retryAfter = retryAfter;
  }
}

// 501. The network has no equivalent for the request, e.g. archiving a Google
// ad or previewing a LinkedIn one.
export class NotSupportedError extends PostProxyError {
  constructor(
    message: string,
    response: Record<string, unknown> | null = null,
  ) {
    super(message, 501, response);
    this.name = "NotSupportedError";
  }
}

// 503. The API is temporarily unavailable; retry after `retryAfter` seconds.
export class ServiceUnavailableError extends PostProxyError {
  retryAfter: number | null;

  constructor(
    message: string,
    response: Record<string, unknown> | null = null,
    retryAfter: number | null = null,
  ) {
    super(message, 503, response);
    this.name = "ServiceUnavailableError";
    this.retryAfter = retryAfter;
  }
}
