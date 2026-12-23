import * as fc from 'fast-check';
import { DAY } from '../../src/domain/dhaka.js';

/** Failures print the seed and the smallest failing example, which fast-check does by default. */
export const RUNS = { numRuns: 500 };

const digits = (length: number) =>
  fc
    .array(fc.integer({ min: 0, max: 9 }), { minLength: length, maxLength: length })
    .map((list) => list.join(''));

const mobiles = fc
  .tuple(fc.integer({ min: 3, max: 9 }), digits(8))
  .map(([third, rest]) => `01${third}${rest}`);
const landlines = fc
  .tuple(fc.integer({ min: 2, max: 9 }), fc.integer({ min: 7, max: 9 }).chain(digits))
  .map(([second, rest]) => `0${second}${rest}`);

/** A valid Bangladesh phone in standard form. */
export const phones = fc.oneof(mobiles, landlines);

const inBangla = (text: string) => text.replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]!);
const GAPS = ['', '', ' ', '-', ' - ', '(', ') '];

/** A phone and one way a person might type it. */
export const typedPhones = phones.chain((phone) =>
  fc
    .record({
      prefix: fc.constantFrom('0', '880', '+880'),
      gaps: fc.array(fc.constantFrom(...GAPS), { minLength: 10, maxLength: 10 }),
      bangla: fc.boolean(),
    })
    .map(({ prefix, gaps, bangla }) => {
      const typed = prefix + [...phone.slice(1)].map((digit, i) => gaps[i]! + digit).join('');
      return { phone, typed: bangla ? inBangla(typed) : typed };
    }),
);

const DHAKA_MIDNIGHT = Date.parse('2026-12-09T18:00:00Z');

/** A moment within about three weeks; many are close to midnight in Dhaka. */
export const moments = fc
  .tuple(
    fc.integer({ min: -10, max: 10 }),
    fc.oneof(
      fc.integer({ min: 0, max: 120_000 }),
      fc.integer({ min: DAY - 120_000, max: DAY - 1 }),
      fc.integer({ min: 0, max: DAY - 1 }),
    ),
  )
  .map(([days, inDay]) => new Date(DHAKA_MIDNIGHT + days * DAY + inDay));

/** A whole minute within ten years. */
export const wholeMinutes = fc
  .integer({ min: 0, max: 10 * 366 * 24 * 60 })
  .map((minutes) => new Date(DHAKA_MIDNIGHT + minutes * 60_000));
