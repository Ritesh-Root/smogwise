// @ts-check
import { rateLimit } from 'express-rate-limit';
import { MINUTE_MS } from '../constants.js';

/**
 * @param {string} error
 * @param {number} limit
 */
const perMinute = (error, limit) =>
  rateLimit({ windowMs: MINUTE_MS, limit, standardHeaders: 'draft-7', legacyHeaders: false, message: { error } });

/**
 * Per-client limits, keyed by IP address (Cloud Run's proxy is trusted for it). The services also hold
 * per-instance hourly budgets on paid Google calls, which bound spend across all clients together.
 * @param {{perMinute: number, modelPerMinute: number}} options
 */
export function createRateLimiters({ perMinute: general, modelPerMinute }) {
  return {
    /** Any API route. */
    general: perMinute('Too many requests. Please wait a minute and try again.', general),
    /** The two routes that call Gemini, which cost money. */
    model: perMinute('You are asking too quickly. Please wait a minute and try again.', modelPerMinute),
  };
}
