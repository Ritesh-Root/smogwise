import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BudgetExceededError } from '../../src/errors.js';
import { createCallBudget } from '../../src/services/budget.js';

describe('call budget', () => {
  it('allows calls up to the limit, then refuses with the seconds left in the window', () => {
    let time = 0;
    const budget = createCallBudget({ limit: 2, now: () => time });
    budget.spend();
    budget.spend();
    time = 600_000; // ten minutes into the hour
    assert.throws(
      () => budget.spend(),
      (error) => error instanceof BudgetExceededError && error.status === 503 && error.retryAfterSeconds === 3000,
    );
  });

  it('starts counting again when the window ends', () => {
    let time = 0;
    const budget = createCallBudget({ limit: 1, windowMs: 1000, now: () => time });
    budget.spend();
    assert.throws(() => budget.spend(), BudgetExceededError);
    time = 1000;
    assert.doesNotThrow(() => budget.spend());
  });
});
