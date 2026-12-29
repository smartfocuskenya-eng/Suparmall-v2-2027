export class HttpError extends Error {
  status: number;
  code: string;
  details?: unknown;
  requestId?: string;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function badRequest(message: string, details?: unknown): HttpError {
  return new HttpError(400, 'BAD_REQUEST', message, details);
}

export function unauthorized(message = 'Sign in to continue.'): HttpError {
  return new HttpError(401, 'UNAUTHORIZED', message);
}

export function forbidden(message = 'You do not have permission to perform this action.'): HttpError {
  return new HttpError(403, 'FORBIDDEN', message);
}

export function notFound(message = 'Record not found.'): HttpError {
  return new HttpError(404, 'NOT_FOUND', message);
}

export function conflict(message: string, details?: unknown): HttpError {
  return new HttpError(409, 'CONFLICT', message, details);
}

export function unprocessable(message: string, details?: unknown): HttpError {
  return new HttpError(422, 'UNPROCESSABLE', message, details);
}

export function serviceUnavailable(message: string): HttpError {
  return new HttpError(503, 'SERVICE_UNAVAILABLE', message);
}
