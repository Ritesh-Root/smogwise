# Testing

197 automated tests in three layers, all run by `npm run check` locally and by CI on every push.
No test touches the network: Google services are replaced by injected fakes.

```bash
npm install
npx playwright install chromium   # once, for the browser tests
npm run check     # lint, format, type check, API tests, UI tests, build, browser tests
npm test          # API tests only, with coverage
npm run test:web  # UI tests only, with coverage
npm run e2e       # real-Chromium tests (needs `npm run build` first)
```

## Layers

| Layer | Runner | Tests | Coverage |
| --- | --- | --- | --- |
| API and domain | Node's built-in `node:test` | 114 | 100% of lines, 97.7% of branches (build fails under 95% lines) |
| UI | Vitest + Testing Library + jsdom | 72 | 98.8% of lines (thresholds enforced) |
| Browser end to end | Playwright in real Chromium, axe-core | 11 runs of 7 tests | desktop light, 375 px phone dark, 320 px phone |

## API and domain suites (`test/`)

| File | Tests | What it proves |
| --- | --- | --- |
| `app.test.js` | 22 | Every route, security headers, caching headers, rate limits, model budget spent only on real calls, 4xx/5xx mapping |
| `engine/impact.test.js` | 13 | Commute emissions and savings, every severity band edge in Google's CPCB, EPA and Universal AQI tables, best and worst daytime hour |
| `services/airQuality.test.js` | 13 | Index choice, one index scale for the whole forecast, forecast window, key in header, cache, budget, timeouts as 502 |
| `validation.test.js` | 11 | Strict schemas: unknown keys, coerced numbers, control characters, Hindi text within the body limit |
| `prompt.test.js` | 10 | Facts given to the model: local times, severity, no null readings, untrusted-input rules |
| `services/assistant.test.js` | 8 | Schema-constrained requests, retry only on timeout, every attempt charged to the budget |
| `middleware.test.js` | 7 | Status mapping, generic messages, `Retry-After`, structured logs |
| `services/cache.test.js` | 6 | TTL, size cap, shared in-flight requests, failed lookups not cached |
| `services/geocode.test.js` | 6 | Search, reverse lookup, long labels shortened, budget, failures |
| `services/timeZone.test.js` | 4 | Offsets with daylight saving and half-hour zones, fallback when unavailable |
| `config.test.js` | 4 | Startup config validation |
| `plan.test.js` | 3 | zod and Gemini schemas describe the same fields and limits |
| `services/upstream.test.js` | 3 | Network errors, timeouts and broken bodies become 502s without leaking URLs |
| `context.test.js` | 2 | The place's time zone wins over the browser's offset; fallback works |
| `services/budget.test.js` | 2 | Hourly ceiling and window reset |

## UI suites (`web/test/`)

| File | Tests | What it proves |
| --- | --- | --- |
| `app.test.jsx` | 20 | Form validation and focus, rejected number entries, the full plan flow, failures, geolocation (including a late answer after typing), a fresh chat per plan, copy-to-share, axe scan |
| `results.test.jsx` | 19 | Air card wording per index, Hindi `lang` marking, impact messages, place-local times, forecast chart and table |
| `format.test.jsx` | 16 | Time formatting in the place's zone, daylight-saving-safe table keys, share text in the plan's language |
| `api.test.jsx` | 7 | Rounded coordinates, timeouts, cut-off replies, history trimming |
| `chat.test.jsx` | 6 | Suggestions, history, retry after failure, a typed draft is never lost |
| `errorBoundary.test.jsx` | 3 | Failure message and reset on a new plan |
| `validation.test.jsx` | 1 | Place validation |

## Browser suite (`e2e/app.spec.js`)

Runs the production server and the built client in real Chromium, with fixed fake data in place of Google:
axe-core at WCAG 2.2 AA (colour contrast included) on the form and the results at three viewports, no
console errors or CSP violations, no sideways scrolling, keyboard use from the skip link, the Hindi plan and
the chat, and the response headers.

## Principles

- **Every fixed bug gets a regression test** that fails on the old code (for example the hourly budget being
  drained by invalid requests, or the Universal AQI band edges).
- **Real browser for what jsdom cannot see:** CSP, colour contrast and layout are tested in Chromium.
- **Deterministic:** fixed clocks, injected fakes, no sleeps except one 50 ms settle in a geolocation race test.
