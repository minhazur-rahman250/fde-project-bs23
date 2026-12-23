import * as fc from 'fast-check';
import type { StepTotal } from '../../src/domain/step-numbers.js';
import { LOST_REASONS, STEPS } from '../../src/domain/types.js';

/** Failures print the seed and the smallest failing example, which fast-check does by default. */
export const RUNS = { numRuns: 500 };

const digits = (length: number) =>
  fc
    .array(fc.integer({ min: 0, max: 9 }), { minLength: length, maxLength: length })
    .map((list) => list.join(''));

/** A valid Bangladesh mobile number in standard form. */
export const phones = fc
  .tuple(fc.integer({ min: 3, max: 9 }), digits(8))
  .map(([third, rest]) => `01${third}${rest}`);

const inBangla = (text: string) => text.replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]!);

/** A phone and one way a person might type it. */
export const typedPhones = phones.chain((phone) =>
  fc
    .record({
      prefix: fc.constantFrom('0', '880', '+880'),
      gaps: fc.array(fc.constantFrom('', '', ' ', '-', ' - '), { minLength: 10, maxLength: 10 }),
      bangla: fc.boolean(),
    })
    .map(({ prefix, gaps, bangla }) => {
      const typed = prefix + [...phone.slice(1)].map((digit, i) => gaps[i]! + digit).join('');
      return { phone, typed: bangla ? inBangla(typed) : typed };
    }),
);

export const steps = fc.constantFrom(...STEPS);
export const openSteps = fc.constantFrom('NEW' as const, 'PROPOSAL_SENT' as const);
export const lostReasons = fc.constantFrom(...LOST_REASONS);

export const leads: fc.Arbitrary<StepTotal[]> = fc.array(
  fc.record({
    step: steps,
    count: fc.constant(1),
    total: fc.integer({ min: 1, max: 999_999_999 }),
  }),
  { maxLength: 200 },
);

const DAY = 24 * 60 * 60 * 1000;
const DHAKA_MIDNIGHT = Date.parse('2026-12-08T18:00:00Z');

/** The start of a Dhaka day within about three years. */
export const dhakaDayStarts = fc
  .integer({ min: -500, max: 500 })
  .map((days) => new Date(DHAKA_MIDNIGHT + days * DAY));

/** A moment inside a day; half of them are within a second of midnight. */
export const momentsOfDay = fc.oneof(
  fc.integer({ min: 0, max: 1000 }),
  fc.integer({ min: DAY - 1000, max: DAY - 1 }),
  fc.integer({ min: 0, max: DAY - 1 }),
);
