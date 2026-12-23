import * as fc from 'fast-check';
import type { Step } from '../src/api/types.js';
import type { ListView } from '../src/lib/list-view.js';

/** Failures print the seed and the smallest failing example, which fast-check does by default. */
export const RUNS = { numRuns: 500 };

export const amounts = fc.integer({ min: 0, max: 999_999_999 });

export const listViews: fc.Arbitrary<ListView> = fc.record({
  q: fc.oneof(fc.string({ unit: 'grapheme' }), fc.constantFrom('নাস', '+880 1711-000', '50%&q=a')),
  step: fc.constantFrom<Step | null>(null, 'NEW', 'PROPOSAL_SENT', 'WON', 'LOST'),
  waiting: fc.boolean(),
  salespersonId: fc.option(fc.uuid()),
  page: fc.integer({ min: 1, max: 999_999_999 }),
});
