// @ts-check
import { z } from 'zod';
import { PLAN_LIMITS } from './constants.js';

const text = z.string().min(1).max(PLAN_LIMITS.text);

/** @param {z.ZodRawShape} shape */
const itemList = (shape) => z.array(z.object(shape)).min(1).max(PLAN_LIMITS.items);

/** Shape the model must return for a plan; anything else is rejected before it reaches the browser. */
export const planSchema = z.object({
  summary: text,
  alerts: z.array(text).max(PLAN_LIMITS.alerts),
  routine: itemList({ time: z.string().min(1).max(PLAN_LIMITS.timeLabel), action: text, impact: text }),
  indoor: itemList({ tip: text, impact: text, cost: z.string().min(1).max(PLAN_LIMITS.cost) }),
  alternatives: itemList({ swap: text, impact: text }),
});

/**
 * Gemini's schema format takes integer limits as strings.
 * @param {string} description
 * @param {number} [maxLength]
 */
const stringField = (description, maxLength = PLAN_LIMITS.text) => ({
  type: 'STRING',
  description,
  maxLength: String(maxLength),
});

/** @param {Record<string, ReturnType<typeof stringField>>} properties */
const objectList = (properties) => ({
  type: 'ARRAY',
  minItems: '1',
  maxItems: String(PLAN_LIMITS.items),
  items: { type: 'OBJECT', properties, required: Object.keys(properties) },
});

/**
 * The same shape and limits in Gemini's response-schema format, so the model is constrained while it
 * writes and a paid answer is not thrown away for being one item too long. A test checks that its
 * fields and limits match `planSchema`.
 */
export const PLAN_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  required: ['summary', 'alerts', 'routine', 'indoor', 'alternatives'],
  properties: {
    summary: stringField("Two sentences on today's air and what matters most for this household."),
    alerts: {
      type: 'ARRAY',
      maxItems: String(PLAN_LIMITS.alerts),
      items: stringField('Urgent warning; empty list when none.'),
    },
    routine: objectList({
      time: stringField('24-hour local time or range, e.g. "07:00-08:00".', PLAN_LIMITS.timeLabel),
      action: stringField('What to do.'),
      impact: stringField('Direct effect on exposure or emissions, with numbers from the context where possible.'),
    }),
    indoor: objectList({
      tip: stringField('Indoor air quality hack.'),
      impact: stringField('What it changes.'),
      cost: stringField('Rough cost in the local currency, e.g. "Free" or a short range.', PLAN_LIMITS.cost),
    }),
    alternatives: objectList({
      swap: stringField('Sustainable alternative to a current habit.'),
      impact: stringField('Emissions or exposure difference, using the impact numbers in the context.'),
    }),
  },
};
