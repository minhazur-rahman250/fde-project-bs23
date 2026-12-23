import * as fc from 'fast-check';
import { addDays } from '../../src/domain/dates.js';
import type { LetterFields } from '../../src/domain/letter.js';

const DAYS_2020_TO_2035 = 5843;

export const localDate = fc
  .integer({ min: 0, max: DAYS_2020_TO_2035 })
  .map((offset) => addDays('2020-01-01', offset));

/** End on or after start, spans up to 800 days, all inside 2020 to 2035. */
export const dateRange = fc
  .tuple(localDate, fc.integer({ min: 0, max: 799 }))
  .map(([start, span]) => {
    const end = addDays(start, span);
    return { start, end: end > '2035-12-31' ? '2035-12-31' : end };
  });

const range = (from: number, to: number) =>
  fc.integer({ min: from, max: to }).map((code) => String.fromCodePoint(code));
const letter = fc.oneof(range(0x0980, 0x09ff), range(0x41, 0x5a), range(0x61, 0x7a));

/** Names of 1 to 40 characters: Bangla block and Latin letters with single spaces. */
export const personName = fc
  .array(fc.array(letter, { minLength: 1, maxLength: 12 }), { minLength: 1, maxLength: 4 })
  .map((words) =>
    words
      .map((word) => word.join(''))
      .join(' ')
      .slice(0, 40)
      .trim(),
  );

export const letterFields: fc.Arbitrary<LetterFields> = fc.record({
  decisionDate: localDate,
  employeeName: personName,
  leaveType: personName,
  startDate: localDate,
  endDate: localDate,
  workingDays: fc.integer({ min: 1, max: 366 }).map(String),
  deciderName: personName,
});
