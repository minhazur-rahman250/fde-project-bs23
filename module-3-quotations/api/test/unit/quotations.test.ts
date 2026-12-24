import { describe, expect, test } from '@jest/globals';
import * as fc from 'fast-check';
import { DAY, monthBounds, monthOf, isMonth } from '../../src/domain/dhaka.js';
import {
  closeAs,
  lastMoment,
  needsApproval,
  refusal,
  statusNow,
  totalOf,
} from '../../src/domain/quotations.js';
import { QUOTATION_STATUSES } from '../../src/domain/types.js';
import { moments, RUNS } from './generators.js';

const at = (text: string) => new Date(`${text.replace(' ', 'T')}+06:00`);
const SENT_AT = at('2026-12-01 10:00:00');
const IN_TIME = at('2026-12-16 23:59:59');
const TOO_LATE = at('2026-12-17 00:00:00');

const amounts = fc.integer({ min: 1, max: 1_00_00_000 });
const lineLists = fc.array(
  fc.record({ price: amounts, quantity: fc.integer({ min: 1, max: 9999 }) }),
  { minLength: 1, maxLength: 50 },
);

describe('examples', () => {
  test('needs approval above 1,00,000 and not at it', () => {
    expect([99_999, 1_00_000, 1_00_001].map(needsApproval)).toEqual([false, false, true]);
  });

  test('ends a quotation of 1 Dec with 16 Dec', () => {
    expect(lastMoment(SENT_AT)).toEqual(at('2026-12-16 23:59:59.999'));
  });

  const base = { total: 60_000, approvedAt: null, validUntil: null };
  const sent = { ...base, status: 'SENT', validUntil: lastMoment(SENT_AT) } as const;

  test('knows which steps each status allows', () => {
    const allowed = (step: Parameters<typeof refusal>[0], other: object = {}) =>
      QUOTATION_STATUSES.filter((status) => {
        const validUntil = ['DRAFT', 'WAITING'].includes(status) ? null : sent.validUntil;
        return refusal(step, { ...base, status, validUntil, ...other }, IN_TIME) === null;
      });
    for (const step of ['CHANGE', 'SEND'] as const) expect(allowed(step)).toEqual(['DRAFT']);
    for (const step of ['TAKE_BACK', 'APPROVE', 'SEND_BACK'] as const) {
      expect(allowed(step)).toEqual(['WAITING']);
    }
    for (const step of ['ACCEPT', 'REJECT'] as const) expect(allowed(step)).toEqual(['SENT']);
    expect(allowed('ASK')).toEqual([]);
    const large = { total: 1_20_000 };
    expect(allowed('ASK', large)).toEqual(['DRAFT']);
    expect(allowed('SEND', large)).toEqual([]);
    expect(allowed('SEND', { ...large, approvedAt: SENT_AT })).toEqual(['DRAFT']);
  });

  test('says that a late answer comes too late', () => {
    expect(statusNow(sent, IN_TIME)).toBe('SENT');
    expect(statusNow(sent, TOO_LATE)).toBe('EXPIRED');
    expect(refusal('ACCEPT', sent, TOO_LATE)).toBe('QUOTATION_EXPIRED');
  });

  test('closes only what is open, and leaves an expired one expired', () => {
    const closed = QUOTATION_STATUSES.map((status) => {
      const validUntil = status === 'SENT' ? sent.validUntil : null;
      return closeAs({ status, validUntil }, IN_TIME, 'CANCELLED');
    });
    expect(closed).toEqual(['CANCELLED', 'CANCELLED', 'CANCELLED', null, null, null, null]);
    expect(closeAs(sent, IN_TIME, 'REJECTED')).toBe('REJECTED');
    expect(closeAs(sent, TOO_LATE, 'REJECTED')).toBe('EXPIRED');
    expect(closeAs(sent, TOO_LATE, 'CANCELLED')).toBe('EXPIRED');
  });

  test('knows which months exist', () => {
    expect(['2026-12', '2027-01'].every(isMonth)).toBe(true);
    expect(['2026-13', '2026-00', '26-12', '2026-12-01', '1999-12', ''].some(isMonth)).toBe(false);
  });

  test('begins a month at midnight in Dhaka', () => {
    expect(monthOf(at('2026-11-30 23:59:59'))).toBe('2026-11');
    expect(monthOf(at('2026-12-01 00:00:00'))).toBe('2026-12');
    expect(monthBounds('2026-12')).toEqual({
      start: at('2026-12-01 00:00:00'),
      next: at('2027-01-01 00:00:00'),
    });
  });
});

describe('properties', () => {
  test('adds up every list of lines exactly', async () => {
    await fc.assert(
      fc.property(lineLists, fc.nat(), (lines, pick) => {
        const total = totalOf(lines);
        const exact = lines.reduce((sum, l) => sum + BigInt(l.price) * BigInt(l.quantity), 0n);
        expect(BigInt(total)).toBe(exact);
        expect(Number.isSafeInteger(total)).toBe(true);
        expect(totalOf([...lines].reverse())).toBe(total);
        // Splitting a quantity into two lines gives the same sum.
        const [split, ...others] = [...lines.slice(pick % lines.length), ...lines].slice(
          0,
          lines.length,
        );
        const part = pick % split!.quantity;
        const parts = [part, split!.quantity - part].map((quantity) => ({ ...split!, quantity }));
        expect(totalOf([...parts, ...others])).toBe(totalOf([split!, ...others]));
      }),
      RUNS,
    );
  });

  test('counts 15 full days from any moment', async () => {
    await fc.assert(
      fc.property(moments, (sentAt) => {
        const last = lastMoment(sentAt);
        const dhaka = (moment: Date) => new Date(moment.getTime() + DAY / 4).toISOString();
        expect(dhaka(last).slice(11)).toBe('23:59:59.999Z');
        const days = Date.parse(dhaka(last).slice(0, 10)) - Date.parse(dhaka(sentAt).slice(0, 10));
        expect(days).toBe(15 * DAY);
        expect(statusNow({ status: 'SENT', validUntil: last }, last)).toBe('SENT');
        const after = new Date(last.getTime() + 1);
        expect(statusNow({ status: 'SENT', validUntil: last }, after)).toBe('EXPIRED');
      }),
      RUNS,
    );
  });

  test('holds every moment in exactly its own month', async () => {
    await fc.assert(
      fc.property(moments, (moment) => {
        const { start, next } = monthBounds(monthOf(moment));
        expect(start <= moment && moment < next).toBe(true);
        expect(monthBounds(monthOf(next)).start).toEqual(next);
        expect(monthOf(next)).not.toBe(monthOf(moment));
      }),
      RUNS,
    );
  });
});
