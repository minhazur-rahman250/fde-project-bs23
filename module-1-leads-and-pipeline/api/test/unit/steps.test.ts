import { describe, expect, test } from '@jest/globals';
import * as fc from 'fast-check';
import { stepNumbers } from '../../src/domain/step-numbers.js';
import { allowedSteps, canMove, checkLostReason, isClosed } from '../../src/domain/steps.js';
import type { LostReason, Step } from '../../src/domain/types.js';
import { leads, RUNS, steps } from './generators.js';

const ALLOWED = ['NEW>PROPOSAL_SENT', 'NEW>LOST', 'PROPOSAL_SENT>WON', 'PROPOSAL_SENT>LOST'];

describe('steps', () => {
  test('allows only the four step changes in any order', async () => {
    await fc.assert(
      fc.property(fc.array(steps, { maxLength: 12 }), (moves) => {
        let step: Step = 'NEW';
        for (const to of moves) {
          const moved = canMove(step, to);
          expect(moved).toBe(ALLOWED.includes(`${step}>${to}`));
          if (step === 'WON' || step === 'LOST') expect(moved).toBe(false);
          if (moved) step = to;
        }
      }),
      RUNS,
    );
  });

  test('offers the next steps and knows closed leads', () => {
    expect(allowedSteps('NEW')).toEqual(['PROPOSAL_SENT', 'LOST']);
    expect(allowedSteps('PROPOSAL_SENT')).toEqual(['WON', 'LOST']);
    expect((['NEW', 'PROPOSAL_SENT', 'WON', 'LOST'] as const).map(isClosed)).toEqual([
      false,
      false,
      true,
      true,
    ]);
  });
});

describe('Lost reason', () => {
  const bad = (to: Step, reason?: LostReason, text?: string) =>
    checkLostReason(to, reason, text).map((error) => error.field);

  test('fits the step', () => {
    expect(bad('LOST', 'NO_ANSWER')).toEqual([]);
    expect(bad('LOST', 'OTHER', 'Moved abroad')).toEqual([]);
    expect(bad('WON')).toEqual([]);
    expect(bad('LOST')).toEqual(['lostReason']);
    expect(bad('WON', 'NO_ANSWER')).toEqual(['lostReason']);
    expect(bad('LOST', 'OTHER')).toEqual(['lostReasonText']);
    expect(bad('LOST', 'NO_ANSWER', 'text')).toEqual(['lostReasonText']);
    expect(bad('WON', 'OTHER', 'text')).toEqual(['lostReason', 'lostReasonText']);
  });

  test('keeps text to 200 characters, counting a Bangla letter as one', () => {
    expect(bad('LOST', 'OTHER', 'ক'.repeat(200))).toEqual([]);
    expect(bad('LOST', 'OTHER', 'ক'.repeat(201))).toEqual(['lostReasonText']);
  });
});

test('gives step numbers that add up to all leads', async () => {
  await fc.assert(
    fc.property(leads, (all) => {
      const numbers = stepNumbers(all);
      expect(numbers.map((row) => row.step)).toEqual(['NEW', 'PROPOSAL_SENT', 'WON', 'LOST']);
      expect(numbers.reduce((sum, row) => sum + row.count, 0)).toBe(all.length);
      const amounts = all.reduce((sum, lead) => sum + lead.total, 0);
      expect(numbers.reduce((sum, row) => sum + row.total, 0)).toBe(amounts);
    }),
    RUNS,
  );
});
