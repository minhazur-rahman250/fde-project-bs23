import { describe, expect, test } from '@jest/globals';
import * as fc from 'fast-check';
import { checkNewTime, listOf } from '../../src/domain/calls.js';
import {
  DAY,
  endOfYearAhead,
  fromDhaka,
  isDate,
  isTime,
  startOfWeek,
  toDhaka,
} from '../../src/domain/dhaka.js';
import { moments, RUNS, wholeMinutes } from './generators.js';

const at = (text: string) => new Date(`${text.replace(' ', 'T')}+06:00`);

describe('examples', () => {
  test('allows the present minute and nothing before it', () => {
    const now = at('2026-12-10 10:00:30');
    expect(checkNewTime(at('2026-12-10 10:00:00'), now)).toBeNull();
    expect(checkNewTime(at('2026-12-10 09:59:00'), now)).toBe('IN_PAST');
  });

  test('sorts calls into Overdue, Today and Upcoming', () => {
    const now = at('2026-12-14 10:00:00');
    expect(listOf(at('2026-12-13 11:00:00'), now)).toBe('OVERDUE');
    expect(listOf(at('2026-12-14 09:00:00'), now)).toBe('TODAY');
    expect(listOf(at('2026-12-15 00:00:00'), now)).toBe('UPCOMING');
  });

  test('keeps a call under Today until midnight in Dhaka', () => {
    const call = at('2026-12-14 09:00:00');
    expect(listOf(call, at('2026-12-14 23:30:00'))).toBe('TODAY');
    expect(listOf(call, at('2026-12-15 00:00:00'))).toBe('OVERDUE');
  });

  test('starts the week on Sunday in Dhaka', () => {
    expect(startOfWeek(at('2026-12-13 00:00:00'))).toEqual(at('2026-12-13 00:00:00'));
    expect(startOfWeek(at('2026-12-12 23:59:00'))).toEqual(at('2026-12-06 00:00:00'));
  });

  test('knows which dates and times exist', () => {
    expect(['2028-02-29', '2026-12-31'].every(isDate)).toBe(true);
    expect(['2026-02-29', '2026-13-01', '26-12-01', '2026-12-1', ''].some(isDate)).toBe(false);
    expect(['00:00', '23:59'].every(isTime)).toBe(true);
    expect(['24:00', '9:00', '10:60', ''].some(isTime)).toBe(false);
    expect(fromDhaka('2026-02-30', '10:00')).toBeNull();
  });

  test('counts a year ahead from a leap day', () => {
    expect(endOfYearAhead(at('2028-02-29 10:00:00'))).toEqual(at('2029-03-02 00:00:00'));
  });
});

describe('properties', () => {
  test('puts every planned call in exactly one list', async () => {
    const order = ['UPCOMING', 'TODAY', 'OVERDUE'];
    await fc.assert(
      fc.property(moments, moments, fc.integer({ min: 0, max: 20 * DAY }), (due, now, later) => {
        const list = listOf(due, now);
        expect(order).toContain(list);
        const next = listOf(due, new Date(now.getTime() + later));
        expect(order.indexOf(next)).toBeGreaterThanOrEqual(order.indexOf(list));
        // The list agrees with the dates people read.
        const [dueDate, today] = [toDhaka(due).date, toDhaka(now).date];
        const expected = dueDate < today ? 'OVERDUE' : dueDate > today ? 'UPCOMING' : 'TODAY';
        expect(list).toBe(expected);
      }),
      RUNS,
    );
  });

  test('gives back the same date and time', async () => {
    await fc.assert(
      fc.property(wholeMinutes, (moment) => {
        const { date, time } = toDhaka(moment);
        expect(fromDhaka(date, time)).toEqual(moment);
      }),
      RUNS,
    );
  });

  test('finds a Sunday at most a week back', async () => {
    await fc.assert(
      fc.property(moments, (now) => {
        const start = startOfWeek(now);
        const { date, time } = toDhaka(start);
        expect(new Date(`${date}T00:00:00Z`).getUTCDay()).toBe(0);
        expect(time).toBe('00:00');
        expect(start <= now && now.getTime() - start.getTime() < 7 * DAY).toBe(true);
      }),
      RUNS,
    );
  });
});
