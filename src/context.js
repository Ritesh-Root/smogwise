// @ts-check
import { commuteImpact, outdoorWindows, severity } from './engine/impact.js';
import { utcOffsetMinutes } from './services/timeZone.js';

/** Which Air Quality API health-advice group applies to each household member. */
const ADVICE_GROUP = {
  children: 'children',
  elderly: 'elderly',
  asthma: 'lungDiseasePopulation',
  pregnant: 'pregnantWomen',
  outdoor_worker: 'athletes',
};

/**
 * Everything the assistant and the UI need to know about one household, gathered once. Daytime hours
 * and clock times follow the place's own time zone; the offset the browser sent is used only when the
 * zone cannot be looked up.
 * @param {{airQuality: import('./types.js').AirQualityService, timeZones: import('./types.js').TimeZoneService}} services
 * @param {import('./types.js').PlanRequest} request
 * @param {number} [now] epoch milliseconds
 * @returns {Promise<import('./types.js').PlanContext>}
 */
export async function buildContext({ airQuality, timeZones }, request, now = Date.now()) {
  const { lat, lng, label, profile } = request;
  const [{ healthByGroup, ...air }, timeZone] = await Promise.all([
    airQuality.getSnapshot(lat, lng, profile.language),
    timeZones.zoneAt(lat, lng),
  ]);
  const offset = timeZone ? utcOffsetMinutes(timeZone, now) : request.utcOffsetMinutes;
  const groupAdvice = profile.household
    .map((member) => ({
      member,
      advice: healthByGroup[ADVICE_GROUP[/** @type {keyof typeof ADVICE_GROUP} */ (member)]],
    }))
    .filter((entry) => entry.advice);
  return {
    location: { label, lat, lng, timeZone, utcOffsetMinutes: offset },
    air: {
      ...air,
      severity: severity(air.index),
      forecast: air.forecast.map((hour) => ({ ...hour, severity: severity(hour.index) })),
    },
    impact: {
      commute: commuteImpact(profile),
      outdoor: outdoorWindows(air.forecast, offset),
    },
    profile,
    groupAdvice,
  };
}
