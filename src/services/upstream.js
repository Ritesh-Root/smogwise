// @ts-check
import { UPSTREAM_TIMEOUT_MS } from '../constants.js';
import { UpstreamError } from '../errors.js';

/**
 * JSON fetcher for a Google Maps Platform API. Every call is charged to the API's budget and times out
 * after UPSTREAM_TIMEOUT_MS. A network error, timeout, error status or unreadable body becomes an
 * UpstreamError, so the client gets a 502 and the log keeps the cause. `description` names the call in
 * that log; URLs are never put in messages because the Geocoding key travels in one.
 * @param {{fetchImpl: typeof fetch, budget: import('./budget.js').CallBudget}} options
 * @returns {(description: string, url: string, init?: RequestInit) => Promise<any>}
 */
export function createUpstreamFetch({ fetchImpl, budget }) {
  return async (description, url, init = {}) => {
    budget.spend();
    let response;
    try {
      response = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS) });
    } catch (cause) {
      throw new UpstreamError(`${description} request failed`, { cause });
    }
    if (!response.ok) throw new UpstreamError(`${description} responded ${response.status}`);
    try {
      return await response.json();
    } catch (cause) {
      throw new UpstreamError(`${description} returned a body that is not JSON`, { cause });
    }
  };
}
