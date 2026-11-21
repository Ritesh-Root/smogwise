// @ts-check
import { HOUR_MS } from '../constants.js';
import { BudgetExceededError } from '../errors.js';

/**
 * A ceiling on paid calls to one Google API from this server instance. Per-client rate limits stop one
 * visitor; this bounds spend when many clients are busy at once. Services charge it at the moment they
 * call Google, so rejected requests and cache hits cost nothing and a retry counts as a second call.
 * @param {{limit: number, windowMs?: number, now?: () => number}} options
 */
export function createCallBudget({ limit, windowMs = HOUR_MS, now = Date.now }) {
  let windowStart = now();
  let used = 0;
  return {
    /** Count one call, or throw BudgetExceededError (a 503 with Retry-After) once this window's calls are used. */
    spend() {
      const time = now();
      if (time - windowStart >= windowMs) {
        windowStart = time;
        used = 0;
      }
      if (used >= limit) throw new BudgetExceededError(Math.ceil((windowStart + windowMs - time) / 1000));
      used += 1;
    },
  };
}

/** @typedef {ReturnType<typeof createCallBudget>} CallBudget */
