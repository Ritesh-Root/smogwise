# Security policy

## Reporting a vulnerability

Please report security issues privately through GitHub's
[private vulnerability reporting](https://github.com/Ritesh-Root/smogwise/security/advisories/new)
rather than a public issue. Include steps to reproduce and the impact you expect. You can expect a first
reply within a few days.

## What is in scope

The deployed app at https://smogwise-295478535981.asia-south1.run.app and the code in this repository.

## How the app is protected

See the Security section of the [README](README.md): strict Content Security Policy, schema validation on
every request, per-client rate limits, hourly budgets on every paid Google call, restricted API keys held
in Secret Manager, and a non-root container. The budgets are kept in memory on each instance, not shared:
with Cloud Run capped at 3 instances, the service-wide ceiling is three times each instance's budget.

## Supported versions

Only the latest commit on `main` is supported.
