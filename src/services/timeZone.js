// @ts-check
import { CALLS_PER_HOUR, TIME_ZONE_CACHE, gridKey } from '../constants.js';
import { UpstreamError } from '../errors.js';
import { logger } from '../logger.js';
import { createCallBudget } from './budget.js';
import { TtlCache } from './cache.js';
import { createUpstreamFetch } from './upstream.js';

const TIME_ZONE_URL = 'https://maps.googleapis.com/maps/api/timezone/json';

/**
 * Minutes a time zone is ahead of UTC at an instant, daylight saving included.
 * @param {string} timeZone IANA name, e.g. "Asia/Kolkata"
 * @param {number} instant epoch milliseconds
 */
export function utcOffsetMinutes(timeZone, instant) {
  const name = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' })
    .formatToParts(instant)
    .find((part) => part.type === 'timeZoneName')?.value;
  const match = /GMT([+-])(\d{2}):(\d{2})/.exec(name ?? '');
  if (!match) return 0; // "GMT" alone: the zone is on UTC
  const minutes = Number(match[2]) * 60 + Number(match[3]);
  return match[1] === '-' ? -minutes : minutes;
}

/**
 * Client for the Google Maps Platform Time Zone API: the time zone of the place a plan is for, so daytime
 * hours and clock times are the household's even when the person reading is somewhere else. Zones are
 * cached per ~1 km cell; the offset is worked out from the zone for each request, so daylight saving
 * changes are picked up. Like Geocoding, this API only accepts the key as a URL parameter.
 * @param {{
 *   apiKey: string,
 *   fetchImpl?: typeof fetch,
 *   budget?: import('./budget.js').CallBudget,
 *   cache?: TtlCache<Promise<string>>,
 *   now?: () => number,
 *   warn?: (message: string, fields?: Record<string, unknown>) => void,
 * }} options
 * @returns {import('../types.js').TimeZoneService}
 */
export function createTimeZoneService({
  apiKey,
  fetchImpl = fetch,
  budget = createCallBudget({ limit: CALLS_PER_HOUR.timeZone }),
  cache = new TtlCache(TIME_ZONE_CACHE),
  now = Date.now,
  warn = logger.warn,
}) {
  const fetchJson = createUpstreamFetch({ fetchImpl, budget });

  /** @param {number} lat @param {number} lng */
  async function lookup(lat, lng) {
    const params = new URLSearchParams({
      location: `${lat},${lng}`,
      timestamp: String(Math.floor(now() / 1000)),
      key: apiKey,
    });
    const data = await fetchJson('Time Zone API', `${TIME_ZONE_URL}?${params}`);
    if (data.status !== 'OK') throw new UpstreamError(`Time Zone API status ${data.status}`);
    return /** @type {string} */ (data.timeZoneId);
  }

  return {
    async zoneAt(lat, lng) {
      try {
        return await cache.getOrCompute(gridKey(lat, lng), () => lookup(lat, lng));
      } catch (error) {
        warn('Time zone unavailable, using the browser offset', { cause: String(error) });
        return null;
      }
    },
  };
}
