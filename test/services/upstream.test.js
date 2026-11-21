import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BudgetExceededError, UpstreamError } from '../../src/errors.js';
import { createCallBudget } from '../../src/services/budget.js';
import { createUpstreamFetch } from '../../src/services/upstream.js';

const respond = (status, json) => async () => ({ ok: status < 400, status, json });

describe('upstream fetch', () => {
  it('returns the JSON body and sends a timeout signal with the request', async () => {
    const seen = [];
    const fetchImpl = async (url, init) => (seen.push({ url, init }), { ok: true, status: 200, json: async () => 1 });
    const fetchJson = createUpstreamFetch({ fetchImpl, budget: createCallBudget({ limit: 5 }) });
    assert.equal(await fetchJson('Test API', 'https://example.test/a', { method: 'POST' }), 1);
    assert.equal(seen[0].init.method, 'POST');
    assert.ok(seen[0].init.signal instanceof AbortSignal);
  });

  it('turns a network failure, a timeout, an error status or a broken body into an UpstreamError', async () => {
    const timeout = Object.assign(new Error('The operation was aborted due to timeout'), { name: 'TimeoutError' });
    const failures = [
      async () => {
        throw new TypeError('fetch failed');
      },
      async () => {
        throw timeout;
      },
      respond(503, async () => ({})),
      respond(200, async () => {
        throw new SyntaxError('Unexpected token <');
      }),
    ];
    for (const fetchImpl of failures) {
      const fetchJson = createUpstreamFetch({ fetchImpl, budget: createCallBudget({ limit: 5 }) });
      await assert.rejects(fetchJson('Test API', 'https://example.test/?key=SECRET'), (error) => {
        assert.ok(error instanceof UpstreamError);
        assert.match(error.message, /^Test API /);
        assert.doesNotMatch(error.message, /SECRET/);
        return true;
      });
    }
  });

  it('charges each call to the budget and makes no request once it is spent', async () => {
    let requests = 0;
    const fetchImpl = async () => (requests++, { ok: true, status: 200, json: async () => ({}) });
    const fetchJson = createUpstreamFetch({ fetchImpl, budget: createCallBudget({ limit: 1 }) });
    await fetchJson('Test API', 'https://example.test/');
    await assert.rejects(fetchJson('Test API', 'https://example.test/'), BudgetExceededError);
    assert.equal(requests, 1);
  });
});
