import { describe, expect, test } from '@jest/globals';
import * as fc from 'fast-check';
import { isWaiting, waitingLimit } from '../../src/domain/waiting.js';
import { dhakaDayStarts, momentsOfDay, openSteps, RUNS } from './generators.js';

/** Ten in the morning in Dhaka on a day of December 2026. */
const morning = (day: number) => new Date(Date.UTC(2026, 11, day, 4));
const DAY = 24 * 60 * 60 * 1000;
const later = (time: Date, ms: number) => new Date(time.getTime() + ms);

describe('Waiting', () => {
  test('marks a lead Waiting on the seventh day', () => {
    expect(isWaiting('NEW', morning(2), morning(9))).toBe(true);
  });

  test('does not mark a lead Waiting on the sixth day', () => {
    expect(isWaiting('NEW', morning(2), morning(8))).toBe(false);
  });

  test('counts waiting days on Dhaka dates', () => {
    const halfPastMidnight = new Date('2026-12-02T18:30:00Z');
    expect(isWaiting('NEW', halfPastMidnight, morning(9))).toBe(false);
    expect(isWaiting('NEW', new Date('2026-12-02T17:59:59.999Z'), morning(9))).toBe(true);
    expect(waitingLimit(morning(9)).toISOString()).toBe('2026-12-02T18:00:00.000Z');
  });

  test('never marks a closed lead Waiting', () => {
    const november = new Date('2026-11-01T04:00:00Z');
    expect(isWaiting('WON', november, morning(9))).toBe(false);
    expect(isWaiting('LOST', november, morning(9))).toBe(false);
  });

  test('stays Waiting on every later day', async () => {
    await fc.assert(
      fc.property(
        openSteps,
        dhakaDayStarts,
        momentsOfDay,
        momentsOfDay,
        fc.integer({ min: 0, max: 60 }),
        (step, day, touchedAt, seenAt, days) => {
          const now = later(day, days * DAY + seenAt);
          expect(isWaiting(step, later(day, touchedAt), now)).toBe(days >= 7);
        },
      ),
      RUNS,
    );
  });

  test('gives one answer at every time of a Dhaka day', async () => {
    await fc.assert(
      fc.property(dhakaDayStarts, momentsOfDay, momentsOfDay, (day, one, other) => {
        const touched = later(day, -7 * DAY + one);
        expect(isWaiting('NEW', touched, later(day, one))).toBe(
          isWaiting('NEW', touched, later(day, other)),
        );
      }),
      RUNS,
    );
  });
});
