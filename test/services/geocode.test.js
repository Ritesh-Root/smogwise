import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LIMITS } from '../../src/constants.js';
import { BudgetExceededError, HttpError, UpstreamError } from '../../src/errors.js';
import { createCallBudget } from '../../src/services/budget.js';
import { createGeocoder } from '../../src/services/geocode.js';
import { fakeFetch } from '../helpers.js';

const result = (address) => ({
  status: 'OK',
  results: [{ formatted_address: address, geometry: { location: { lat: 28.61, lng: 77.21 } } }],
});
const OK = result('New Delhi, Delhi, India');
const geocoder = (routes, options = {}) => {
  const { impl, requests } = fakeFetch(routes);
  return { requests, geocoder: createGeocoder({ apiKey: 'secret key', fetchImpl: impl, ...options }) };
};

describe('geocoder', () => {
  it('returns coordinates for a place name and caches case-insensitively', async () => {
    const { geocoder: g, requests } = geocoder([['geocode', 200, OK]]);
    assert.deepEqual(await g.search('Delhi'), { lat: 28.61, lng: 77.21, label: 'New Delhi, Delhi, India' });
    await g.search('delhi');
    assert.equal(requests.length, 1);
    assert.match(requests[0].url, /address=Delhi&key=secret\+key/);
  });

  it('reverse geocodes but keeps the coordinates the caller supplied', async () => {
    const { geocoder: g } = geocoder([['geocode', 200, OK]]);
    assert.deepEqual(await g.reverse(28.7, 77.1), { lat: 28.7, lng: 77.1, label: 'New Delhi, Delhi, India' });
  });

  it('reports an unknown place as a 404', async () => {
    const { geocoder: g } = geocoder([['geocode', 200, { status: 'ZERO_RESULTS', results: [] }]]);
    await assert.rejects(g.search('zzzz'), (error) => error instanceof HttpError && error.status === 404);
  });

  it('reports a denied key or a failing service as an UpstreamError', async () => {
    await assert.rejects(
      geocoder([['geocode', 200, { status: 'REQUEST_DENIED' }]]).geocoder.search('Delhi'),
      UpstreamError,
    );
    await assert.rejects(geocoder([['geocode', 503, {}]]).geocoder.search('Delhi'), /503/);
  });

  it('shortens a long address to a label the plan request accepts', async () => {
    const long = `Gate 2, ${'Very Long Industrial Estate Road, '.repeat(5)}New Delhi, Delhi 110001, India`;
    const { geocoder: g } = geocoder([['geocode', 200, result(long)]]);
    const { label } = await g.search('Delhi industrial estate');
    assert.equal(label.length, LIMITS.labelMax);
    assert.ok(label.startsWith('Gate 2, Very Long Industrial Estate Road'));
    assert.ok(label.endsWith('…'));
  });

  it('charges each uncached lookup to its hourly budget and stops calling once it is spent', async () => {
    const { geocoder: g, requests } = geocoder([['geocode', 200, OK]], { budget: createCallBudget({ limit: 1 }) });
    await g.search('Delhi');
    await g.search('delhi'); // cached: free
    await assert.rejects(g.search('Mumbai'), BudgetExceededError);
    assert.equal(requests.length, 1);
  });
});
