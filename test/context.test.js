import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildContext } from '../src/context.js';
import { PLAN_REQUEST_BODY, SNAPSHOT } from './helpers.js';

const NOW = Date.parse('2026-11-18T05:00:00Z');
const services = (zone) => ({
  airQuality: { getSnapshot: async () => SNAPSHOT },
  timeZones: { zoneAt: async () => zone },
});

describe('buildContext', () => {
  it("uses the place's own time zone, not the offset the browser sent", async () => {
    const fromLondon = { ...PLAN_REQUEST_BODY, utcOffsetMinutes: 0 };
    const context = await buildContext(services('Asia/Kolkata'), fromLondon, NOW);
    assert.deepEqual(context.location, {
      label: 'New Delhi, India',
      lat: 28.61,
      lng: 77.21,
      timeZone: 'Asia/Kolkata',
      utcOffsetMinutes: 330,
    });
    // At +05:30 the 02:00 reading is at night, so the cleanest daytime hour is 15:00 (AQI 200).
    assert.equal(context.impact.outdoor.best.aqi, 200);
  });

  it("falls back to the browser's offset when the zone cannot be looked up", async () => {
    const context = await buildContext(services(null), { ...PLAN_REQUEST_BODY, utcOffsetMinutes: 0 }, NOW);
    assert.equal(context.location.timeZone, null);
    assert.equal(context.location.utcOffsetMinutes, 0);
    // At UTC the 20:30Z reading counts as daytime, so it becomes the cleanest hour.
    assert.equal(context.impact.outdoor.best.aqi, 100);
  });
});
