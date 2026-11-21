import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createCallBudget } from '../../src/services/budget.js';
import { createTimeZoneService, utcOffsetMinutes } from '../../src/services/timeZone.js';
import { fakeFetch } from '../helpers.js';

const NOW = Date.parse('2026-11-18T05:00:00Z');
const service = (routes, options = {}) => {
  const { impl, requests } = fakeFetch(routes);
  const warnings = [];
  const timeZones = createTimeZoneService({
    apiKey: 'secret key',
    fetchImpl: impl,
    now: () => NOW,
    warn: (message) => warnings.push(message),
    ...options,
  });
  return { timeZones, requests, warnings };
};

describe('utcOffsetMinutes', () => {
  it('gives the offset of a zone at an instant, daylight saving included', () => {
    assert.equal(utcOffsetMinutes('Asia/Kolkata', NOW), 330);
    assert.equal(utcOffsetMinutes('Asia/Calcutta', NOW), 330); // the alias Google returns for Delhi
    assert.equal(utcOffsetMinutes('America/New_York', NOW), -300);
    assert.equal(utcOffsetMinutes('America/New_York', Date.parse('2026-07-01T12:00:00Z')), -240);
    assert.equal(utcOffsetMinutes('Asia/Kathmandu', NOW), 345);
    assert.equal(utcOffsetMinutes('UTC', NOW), 0);
  });
});

describe('time zone service', () => {
  it('looks up the zone for a place once per ~1 km cell, with the key and the current time', async () => {
    const { timeZones, requests } = service([['timezone', 200, { status: 'OK', timeZoneId: 'Asia/Calcutta' }]]);
    assert.equal(await timeZones.zoneAt(28.6512, 77.3101), 'Asia/Calcutta');
    assert.equal(await timeZones.zoneAt(28.6499, 77.3099), 'Asia/Calcutta');
    assert.equal(requests.length, 1);
    const params = new URL(requests[0].url).searchParams;
    assert.equal(params.get('location'), '28.6512,77.3101');
    assert.equal(params.get('timestamp'), String(NOW / 1000));
    assert.equal(params.get('key'), 'secret key');
  });

  it('returns null and warns when the zone cannot be found, and tries again next time', async () => {
    const { timeZones, requests, warnings } = service([['timezone', 200, { status: 'ZERO_RESULTS' }]]);
    assert.equal(await timeZones.zoneAt(0, -150), null);
    assert.equal(await timeZones.zoneAt(0, -150), null);
    assert.equal(requests.length, 2);
    assert.deepEqual(warnings, [
      'Time zone unavailable, using the browser offset',
      'Time zone unavailable, using the browser offset',
    ]);
  });

  it('returns null when its hourly budget is spent instead of failing the plan', async () => {
    const { timeZones, requests } = service([['timezone', 200, { status: 'OK', timeZoneId: 'Asia/Kolkata' }]], {
      budget: createCallBudget({ limit: 1 }),
    });
    assert.equal(await timeZones.zoneAt(28.65, 77.31), 'Asia/Kolkata');
    assert.equal(await timeZones.zoneAt(19.07, 72.88), null);
    assert.equal(requests.length, 1);
  });
});
