// @ts-check
import { BudgetExceededError, HttpError, UpstreamError } from '../errors.js';

const GENERIC_MESSAGES = /** @type {Record<number, string>} */ ({
  404: 'Not found',
  500: 'Something went wrong. Please try again.',
  502: 'A data service is temporarily unavailable. Please try again shortly.',
});

/**
 * HTTP status for an error: our own errors keep theirs and upstream failures are 502. Express's body parser
 * and static file handler raise errors with a 4xx `status` for client mistakes (bad JSON, too large, an
 * unsupported charset, a missing file, a path outside the assets folder); those keep their status but get
 * a generic message. Anything else is a bug on our side (500). Google clients wrap their own failures as
 * UpstreamError, so an upstream 4xx never reaches the client as if the client had made the mistake.
 * @param {any} error
 */
export function statusFor(error) {
  if (error instanceof HttpError) return error.status;
  if (error instanceof UpstreamError) return 502;
  if (Number.isInteger(error?.status) && error.status >= 400 && error.status < 500) return error.status;
  return 500;
}

/** Fallback for unknown API routes. */
export const apiNotFound = (
  /** @type {import('express').Request} */ _req,
  /** @type {import('express').Response} */ res,
) => res.status(404).json({ error: 'Not found' });

/**
 * Central error handler: clients get safe messages only; the stack and cause go to the log.
 * @param {(entry: import('../logger.js').LogEntry) => void} log
 * @returns {import('express').ErrorRequestHandler}
 */
export function createErrorHandler(log) {
  return (error, req, res, _next) => {
    const status = statusFor(error);
    if (status >= 500) {
      log({
        severity: 'ERROR',
        message: error.message,
        stack: error.stack,
        cause: error.cause ? String(error.cause) : undefined,
        status,
        method: req.method,
        path: req.path,
      });
    }
    if (error instanceof BudgetExceededError) res.set('Retry-After', String(error.retryAfterSeconds));
    const message = error instanceof HttpError ? error.message : (GENERIC_MESSAGES[status] ?? 'Invalid request.');
    res.status(status).json({ error: message });
  };
}
