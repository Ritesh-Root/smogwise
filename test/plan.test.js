import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PLAN_LIMITS } from '../src/constants.js';
import { PLAN_RESPONSE_SCHEMA, planSchema } from '../src/plan.js';
import { PLAN } from './helpers.js';

describe('plan schemas', () => {
  it('the zod schema and the Gemini response schema describe the same fields', () => {
    assert.deepEqual(Object.keys(PLAN_RESPONSE_SCHEMA.properties).sort(), Object.keys(planSchema.shape).sort());
    for (const section of ['routine', 'indoor', 'alternatives']) {
      assert.deepEqual(
        Object.keys(PLAN_RESPONSE_SCHEMA.properties[section].items.properties).sort(),
        Object.keys(planSchema.shape[section].element.shape).sort(),
        section,
      );
      assert.deepEqual(
        PLAN_RESPONSE_SCHEMA.properties[section].items.required.sort(),
        Object.keys(planSchema.shape[section].element.shape).sort(),
      );
    }
  });

  it('accepts a complete plan and rejects missing sections or oversized text', () => {
    assert.equal(planSchema.safeParse(PLAN).success, true);
    assert.equal(planSchema.safeParse({ ...PLAN, routine: [] }).success, false);
    assert.equal(planSchema.safeParse({ ...PLAN, summary: 'x'.repeat(601) }).success, false);
  });

  it('gives the model the same limits the server enforces, so a valid answer is never thrown away', () => {
    const { properties } = PLAN_RESPONSE_SCHEMA;
    const items = (count) => Array.from({ length: count }, () => PLAN.routine[0]);
    for (const section of ['routine', 'indoor', 'alternatives']) {
      assert.equal(properties[section].minItems, '1', section);
      assert.equal(properties[section].maxItems, String(PLAN_LIMITS.items), section);
    }
    assert.equal(planSchema.safeParse({ ...PLAN, routine: items(PLAN_LIMITS.items) }).success, true);
    assert.equal(planSchema.safeParse({ ...PLAN, routine: items(PLAN_LIMITS.items + 1) }).success, false);

    assert.equal(properties.alerts.maxItems, String(PLAN_LIMITS.alerts));
    assert.equal(properties.summary.maxLength, String(PLAN_LIMITS.text));
    assert.equal(properties.routine.items.properties.time.maxLength, String(PLAN_LIMITS.timeLabel));
    assert.equal(properties.indoor.items.properties.cost.maxLength, String(PLAN_LIMITS.cost));
    assert.equal(planSchema.safeParse({ ...PLAN, summary: 'x'.repeat(PLAN_LIMITS.text) }).success, true);
  });
});
