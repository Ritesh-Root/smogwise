# Code quality

How SmogWise is structured, which rules keep it readable, and where each rule is enforced. Every claim
here points at a file you can open or a check that fails the build.

## Architecture: one job per module

| Layer | Files | Responsibility |
| --- | --- | --- |
| Composition root | `server.js` | Reads config, builds the real Google clients, starts the server, shuts down on SIGTERM |
| HTTP | `src/app.js`, `src/routes/api.js`, `src/middleware/` | Headers, static files, per-client rate limits, the three API routes, one error handler |
| Domain | `src/context.js`, `src/engine/impact.js` | Gathers the facts for one household; the impact maths is pure (no I/O, no clock, no randomness) |
| AI | `src/services/assistant.js`, `src/prompt.js`, `src/plan.js` | Gemini calls, the system instruction, the plan schemas |
| Integrations | `src/services/{airQuality,geocode,timeZone}.js`, `src/services/upstream.js` | Google Maps Platform clients sharing one fetch helper |
| Cross-cutting | `src/services/{budget,cache}.js`, `src/errors.js`, `src/logger.js`, `src/config.js` | Hourly call budgets, TTL cache, typed errors, structured logs, validated config |
| Shared contract | `src/shared/options.js`, `src/constants.js`, `src/validation.js` | Choices, limits and schemas imported by both the server and the browser |
| Client | `web/App.jsx`, `web/components/`, `web/hooks/`, `web/api.js`, `web/format.js` | Presentational components; state in small hooks (`usePlace`, `useLocate`, `usePlan`, `useChat`) |

## Design decisions

| Decision | Why | Evidence |
| --- | --- | --- |
| **The model explains, the code calculates** | Emission and best-hour numbers must be reproducible and testable, so a pure engine computes them and Gemini is told to quote them | `src/engine/impact.js`, `test/engine/impact.test.js` |
| **Dependency injection everywhere** | `createApp` takes its services; every service takes `fetchImpl`, `budget`, `cache`, `now` and `warn`. Tests run with no network and a fixed clock | `src/app.js`, `src/services/*.js`, `test/helpers.js` |
| **One source of truth for limits** | `PLAN_LIMITS` builds both the zod schema and Gemini's response schema; `LIMITS` is shared by the API validation and the form | `src/plan.js`, `src/constants.js`, `web/constants.js`, `test/plan.test.js` |
| **Data-driven tables, not branches** | AQI breakpoints, Universal AQI bands and commute emission factors are frozen tables, matching Google's published index tables | `src/engine/impact.js`, `src/shared/options.js` |
| **Typed errors with one mapping** | `HttpError` (safe to show), `BudgetExceededError` (503 + `Retry-After`) and `UpstreamError` (502, cause logged) are mapped in one place | `src/errors.js`, `src/middleware/errors.js`, `test/middleware.test.js` |
| **Validate at the boundary** | Strict zod objects reject unknown keys, coerced numbers and oversized text before any code runs | `src/validation.js`, `test/validation.test.js` |
| **Graceful degradation** | No forecast, no time zone, or an exhausted Time Zone budget each degrade to a working plan with a logged warning instead of an error | `src/services/airQuality.js`, `src/services/timeZone.js`, `test/context.test.js` |
| **No magic numbers** | Timeouts, cache sizes, limits and budgets are named constants with a comment on why | `src/constants.js`, `web/constants.js` |

## Enforced rules

Every rule below fails `npm run lint`, which CI runs on every push (`eslint.config.js`). They apply to all
application code, server and browser alike.

| Rule | Limit |
| --- | --- |
| `complexity` | at most 10 paths per function |
| `max-depth` | at most 3 levels of nesting |
| `max-params` | at most 4 parameters (larger inputs are named option objects) |
| `max-nested-callbacks` | at most 3 |
| `max-lines` | at most 250 lines per file |
| `max-lines-per-function` | at most 60 lines per function or component |
| `jsdoc/require-jsdoc` | a JSDoc comment on every exported function, component and class |
| `no-console` | logging goes through `src/logger.js` as structured JSON |
| `no-shadow`, `no-param-reassign`, `no-nested-ternary`, `no-implicit-coercion`, `consistent-return` | no hidden state changes or surprising conversions |
| `eqeqeq`, `no-var`, `prefer-const`, `prefer-template`, `curly` | consistent, explicit code |
| `react-hooks/*` | hook order and dependency rules in the client |

Also enforced in CI:

- **Types.** Server code is `// @ts-check` with JSDoc types and is checked by `tsc --strict` (`npm run typecheck`,
  `jsconfig.json`). Shared shapes live in `src/types.js` and `web/types.js`.
- **Formatting.** Prettier (`npm run format:check`) and `.editorconfig`.
- **Tests and coverage.** 197 tests; API coverage must stay at or above 95% of lines (it is 100%). See [TESTING.md](TESTING.md).
- **Supply chain.** `npm audit`, `npm audit signatures`, CodeQL, Dependabot, and GitHub Actions pinned by commit SHA.

## Review

The codebase has been through an independent multi-agent code review and a full-repository
[CodeRabbit](https://coderabbit.ai) review (19 comments) plus OpenAI Codex review (3 comments) on
[pull request #2](https://github.com/Ritesh-Root/smogwise/pull/2). Every actionable finding was fixed with a
regression test in commit `30b96ca`.
