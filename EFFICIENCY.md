# Efficiency

SmogWise makes as few paid calls as it can, does independent work in parallel, and sends the browser only
what the current screen needs.

## Server

| Technique | Detail | Evidence |
| --- | --- | --- |
| Caching | Air quality per ~1 km cell and language for 10 minutes, geocoding for 24 hours, time zones for a week; size-capped | `src/constants.js`, `src/services/cache.js` |
| Request coalescing | Concurrent identical lookups share one in-flight request; failed lookups are not cached | `src/services/cache.js`, `test/services/cache.test.js` |
| Parallel I/O | Current conditions, forecast and time zone are fetched at the same time | `src/services/airQuality.js`, `src/context.js` |
| Small prompt | The model gets only the fields it needs, with times already converted to local time | `src/prompt.js` |
| Fast model settings | Gemini 3.8 Flash, thinking level low, schema-constrained JSON, output token caps | `src/services/assistant.js`, `src/constants.js` |
| No wasted paid calls | The plan schema gives Gemini the same limits the server enforces, so a valid answer is never rejected; retries only on timeout | `src/plan.js`, `test/plan.test.js` |
| Bounded spend | Per-client rate limits and per-instance hourly budgets on every paid Google call, charged only when a call is made | `src/services/budget.js`, `src/middleware/rateLimits.js` |
| Timeouts | 8 s per Maps call, 25 s per Gemini attempt, 60 s in the browser | `src/constants.js`, `web/constants.js` |
| Transfer | Brotli or gzip compression; fingerprinted assets cached for a year as immutable; the HTML always revalidates | `src/app.js`, `test/app.test.js` |
| Hosting | Cloud Run scales to zero and is capped at 3 instances | README, Deploy |

## Browser

| Technique | Detail |
| --- | --- |
| Code splitting | The first screen loads only the form. The results (34 kB gzipped) and the chat with its Markdown renderer (64 kB gzipped) load on demand |
| No third-party requests | No web fonts, analytics or CDNs; everything is served from the app's own origin |
| Fewer lookups | A place that was already looked up is not geocoded again; coordinates are rounded to ~1 km so nearby households share cache entries |

## Measured

On the live service (Cloud Run, asia-south1, `gemini-3.8-flash`):

- A plan takes about 7 s once the instance is warm (median 7.1 s over five requests, 21 Nov 2026) and
  10 to 12 s for the first request to a new place, when the caches are cold.
- A chat answer takes about 2.5 to 3 s.
- Place lookups take 0.3 to 0.5 s.
