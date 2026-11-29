# Changelog

## 2026-11-29

- Size and complexity limits (complexity 10, depth 3, 60-line functions, 250-line files) and JSDoc on every
  export now apply to the browser code as well as the server, enforced by lint.
- The household form is split into field groups; chat and location logic moved into `useChat` and `useLocate`.
- Evidence documents for each review criterion: CODE_QUALITY, TESTING, EFFICIENCY, ACCESSIBILITY,
  PROBLEM_ALIGNMENT and SECURITY.

## 2026-11-21

Fixes from an independent code review, a full-repository CodeRabbit review and an OpenAI Codex review
(PR #2), each with a regression test:

- Hourly budgets on every paid Google call, charged per real call (invalid requests no longer use them up;
  retries are counted).
- The place's own time zone (Google Time Zone API) for daytime hours and local times.
- Universal AQI band edges match Google's table; forecast hours share the current reading's index; the
  forecast starts at the next full hour.
- Google timeouts and network errors return 502; Express client errors keep their 4xx status.
- The air card is headed with the index's own category, in the plan's language.
- A new chat for every plan; a typed draft survives a suggested question; rejected number entries block the
  plan; a late location result no longer overwrites a typed place.

## 2026-11-18

- Gemini 3.8 Flash; React 19 and Astryx client; Hindi plans; 24-hour forecast chart; copy-to-share; strict CSP;
  156 automated tests including real-Chromium accessibility checks.
