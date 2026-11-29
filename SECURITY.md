# Security

## Reporting a vulnerability

Please report security issues privately through GitHub's
[private vulnerability reporting](https://github.com/Ritesh-Root/smogwise/security/advisories/new)
rather than a public issue. Include steps to reproduce and the impact you expect. You can expect a first
reply within a few days. In scope: the deployed app at https://smogwise-295478535981.asia-south1.run.app and
the code in this repository. Only the latest commit on `main` is supported.

## How the app is protected

| Threat | Control | Evidence |
| --- | --- | --- |
| Cross-site scripting | Strict Content Security Policy with no `unsafe-inline` or `unsafe-eval`; `script-src-attr 'none'`; the one style element the design system injects is allowed by SHA-256 hash. Model output is rendered as React text or by the design system's Markdown component, never as raw HTML | `src/middleware/security.js`, `test/app.test.js`, `e2e/app.spec.js` (no CSP violations) |
| Clickjacking, sniffing, downgrade | `frame-ancestors 'none'`, `X-Frame-Options: DENY`, `nosniff`, HSTS, a restrictive Permissions-Policy (Helmet) | `src/middleware/security.js`, `test/app.test.js` |
| Malformed or hostile input | Strict zod schemas on every request: unknown keys rejected, numbers must be real numbers, enums for choices, length limits, control characters stripped; 32 kB body limit | `src/validation.js`, `test/validation.test.js` |
| Prompt injection | Place names, notes and every chat turn (including earlier "model" turns, which the browser supplies) are marked as untrusted data in the instructions; the model is limited to air-quality topics; plan output must match a schema and is validated again on the server. Nothing is stored or shared between users, so an injection can only affect the attacker's own session | `src/prompt.js`, `src/plan.js`, `test/prompt.test.js` |
| Cost abuse | Per-client limits (30 requests a minute, 10 to the model routes) and per-instance hourly budgets on every paid Google call (600 Gemini attempts, 1,200 Air Quality, 600 Geocoding, 600 Time Zone), charged only when a call is made; 25 s model timeout with one retry on timeout; Cloud Run capped at 3 instances | `src/middleware/rateLimits.js`, `src/services/budget.js`, `test/app.test.js` |
| Secret exposure | No secrets in the repository. The Maps key lives in Secret Manager and is restricted to the three APIs it needs; Gemini uses the service account's identity, so there is no model key. Request URLs (where Geocoding and Time Zone require the key) never appear in errors or logs | `src/services/upstream.js`, `test/services/upstream.test.js` |
| Information leaks | Clients get generic messages; stack traces and upstream causes go only to structured logs; `x-powered-by` removed | `src/middleware/errors.js`, `test/middleware.test.js` |
| Privacy | "Use my location" rounds coordinates to ~1 km in the browser; only the place name (not coordinates) is sent to Gemini; request bodies are not logged | `web/api.js`, `src/prompt.js` |
| Supply chain | Production dependencies have no known vulnerabilities (`npm audit` in CI); `npm audit signatures`; CodeQL; Dependabot; Actions pinned by commit SHA; non-root container with production dependencies only | `.github/workflows/`, `Dockerfile` |

The budgets are kept in memory on each instance, not shared: with Cloud Run capped at 3 instances, the
service-wide ceiling is three times each instance's budget. Set a billing budget alert on the project too.
