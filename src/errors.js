// @ts-check
/** An error whose message is safe to show to the client. */
export class HttpError extends Error {
  /**
   * @param {number} status HTTP status code
   * @param {string} message client-safe message
   * @param {ErrorOptions} [options]
   */
  constructor(status, message, options) {
    super(message, options);
    this.name = 'HttpError';
    this.status = status;
  }
}

/** An hourly budget for a paid Google API is used up on this instance. The client is told when to retry. */
export class BudgetExceededError extends HttpError {
  /** @param {number} retryAfterSeconds */
  constructor(retryAfterSeconds) {
    super(503, 'SmogWise is very busy right now. Please try again in a few minutes.');
    this.name = 'BudgetExceededError';
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

/** A failure talking to Google (Maps APIs or Gemini). Its message is for logs, never for clients. */
export class UpstreamError extends Error {
  /**
   * @param {string} message
   * @param {ErrorOptions} [options]
   */
  constructor(message, options) {
    super(message, options);
    this.name = 'UpstreamError';
  }
}
