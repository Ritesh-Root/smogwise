import { badness } from '../src/engine/impact.js';
import { stringsFor } from './strings.js';

// The server's engine ranks hours the same way, so the chart and the plan can never disagree.
export { badness };

/**
 * "3:30 pm" style time at the place the plan is for, or in the browser's time zone when the server
 * could not look the place's zone up.
 * @param {string} iso
 * @param {string | null} [timeZone] IANA name, e.g. "Asia/Kolkata"
 */
export const formatHour = (iso, timeZone) =>
  new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', timeZone: timeZone ?? undefined });

/** CSS class that sets the severity colour custom properties. */
export const severityClass = (/** @type {number} */ level) => `sev-${level}`;

/**
 * Everything the forecast chart and its table need, worked out once. Rows are keyed by the full
 * timestamp, because two hours can share a clock label on the day daylight saving ends.
 * @param {import('./types.js').ForecastHour[]} forecast must not be empty
 * @param {string | null} [timeZone]
 */
export function summariseForecast(forecast, timeZone) {
  const worstBadness = Math.max(...forecast.map((hour) => badness(hour.index)), 1);
  const best = forecast.reduce((a, b) => (badness(b.index) < badness(a.index) ? b : a));
  const peak = forecast.reduce((a, b) => (badness(b.index) > badness(a.index) ? b : a));
  const summary =
    `Forecast air quality for the next ${forecast.length} hours. ` +
    `Cleanest at ${formatHour(best.time, timeZone)} (AQI ${best.index.aqi}), ` +
    `most polluted at ${formatHour(peak.time, timeZone)} (AQI ${peak.index.aqi}).`;
  const rows = forecast.map((hour) => ({
    id: hour.time,
    time: formatHour(hour.time, timeZone),
    aqi: hour.index.aqi,
    category: hour.index.category,
  }));
  return { worstBadness, summary, rows };
}

/**
 * Plain-text version of a plan, in the plan's language, for pasting into a family or community group chat.
 * The air quality category comes from the Air Quality API in the plan's language too.
 * @param {import('./types.js').PlanResult} result
 * @param {string} [language]
 */
export function planToText({ location, air, plan }, language = 'en') {
  const t = stringsFor(language);
  const reading = `${air.index.name} ${air.index.aqi}`;
  const lines = [
    `${t.sharePlanFor} ${location.label}`,
    `${t.airNow}: ${air.index.category ? `${air.index.category} (${reading})` : reading}`,
    '',
    plan.summary,
  ];
  if (plan.alerts.length > 0) lines.push('', `${t.alerts}:`, ...plan.alerts.map((alert) => `- ${alert}`));
  lines.push('', `${t.routine}:`, ...plan.routine.map((r) => `- ${r.time}: ${r.action} (${r.impact})`));
  lines.push('', `${t.indoor}:`, ...plan.indoor.map((i) => `- ${i.tip} [${i.cost}] (${i.impact})`));
  lines.push('', `${t.swaps}:`, ...plan.alternatives.map((a) => `- ${a.swap} (${a.impact})`));
  return lines.join('\n');
}
