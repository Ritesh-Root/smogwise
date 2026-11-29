# Contributing

## Set up

```bash
npm install
npx playwright install chromium
cp .env.example .env    # only needed to run against real Google services
```

## Before you open a pull request

`npm run check` must pass. It runs lint (with the size and complexity limits in
[CODE_QUALITY.md](CODE_QUALITY.md)), the Prettier check, the strict type check, the API and UI tests with
coverage thresholds, the production build and the browser tests. CI runs the same steps and also builds the
Docker image, audits dependencies and runs CodeQL.

## Conventions

- One job per module; new Google calls go through `createUpstreamFetch` and an hourly `createCallBudget`.
- Numbers the app shows are computed in `src/engine/` and tested there; the model may only quote them.
- Limits and choices live in `src/constants.js` and `src/shared/options.js`, shared by the server and the form.
- Every fixed bug gets a test that fails without the fix.
- UI text is plain English, and anything in another language is marked with its `lang`.
- Commit messages say why, not only what.
