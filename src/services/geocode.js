// @ts-check
import { CALLS_PER_HOUR, GEOCODE_CACHE, LIMITS, gridKey } from '../constants.js';
import { HttpError, UpstreamError } from '../errors.js';
import { createCallBudget } from './budget.js';
import { TtlCache } from './cache.js';
import { createUpstreamFetch } from './upstream.js';

const GEOCODE_URL = 'https://maps.googleapis.com/maps/api/geocode/json';

/**
 * Shorten an address to the label length the API accepts, so a long formatted address can still get a plan.
 * @param {string} label
 */
const fitLabel = (label) => (label.length <= LIMITS.labelMax ? label : `${label.slice(0, LIMITS.labelMax - 1)}…`);

/**
 * Client for the Google Maps Platform Geocoding API. Unlike the Air Quality API, it only accepts the key
 * as a URL parameter, which is why request URLs never appear in errors or logs.
 * @param {{
 *   apiKey: string,
 *   fetchImpl?: typeof fetch,
 *   budget?: import('./budget.js').CallBudget,
 *   cache?: TtlCache<Promise<import('../types.js').Place>>,
 * }} options
 * @returns {import('../types.js').Geocoder}
 */
export function createGeocoder({
  apiKey,
  fetchImpl = fetch,
  budget = createCallBudget({ limit: CALLS_PER_HOUR.geocoding }),
  cache = new TtlCache(GEOCODE_CACHE),
}) {
  const fetchJson = createUpstreamFetch({ fetchImpl, budget });

  /** @param {Record<string, string>} params */
  async function lookup(params) {
    const data = await fetchJson('Geocoding API', `${GEOCODE_URL}?${new URLSearchParams({ ...params, key: apiKey })}`);
    if (data.status === 'ZERO_RESULTS') {
      throw new HttpError(404, 'We could not find that place. Try a city or neighbourhood name.');
    }
    if (data.status !== 'OK') throw new UpstreamError(`Geocoding API status ${data.status}`);
    const [best] = data.results;
    return {
      lat: best.geometry.location.lat,
      lng: best.geometry.location.lng,
      label: fitLabel(best.formatted_address),
    };
  }

  return {
    search(query) {
      return cache.getOrCompute(`q:${query.toLowerCase()}`, () => lookup({ address: query }));
    },
    async reverse(lat, lng) {
      const place = await cache.getOrCompute(`r:${gridKey(lat, lng)}`, () =>
        lookup({ latlng: `${lat},${lng}`, result_type: 'locality|sublocality|administrative_area_level_2' }),
      );
      return { lat, lng, label: place.label };
    },
  };
}
