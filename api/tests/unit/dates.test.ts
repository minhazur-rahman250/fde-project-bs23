import { describe, expect, test } from '@jest/globals';
import * as fc from 'fast-check';
import {
  addDays,
  countWorkingDays,
  formatDate,
  isLocalDate,
  isWorkingDay,
  splitByYear,
  validateDates,
} from '../../src/domain/dates.js';
import { dateRange, localDate } from './generators.js';

const TODAY = '2026-12-22';

describe('countWorkingDays', () => {
  test('AC-05.1 counts Thursday to Monday as 3 working days', () => {
    expect(countWorkingDays('2027-01-07', '2027-01-11')).toBe(3);
  });
  test('AC-05.2 counts a Friday and Saturday as 0 working days', () => {
    expect(countWorkingDays('2027-01-15', '2027-01-16')).toBe(0);
  });
  test('AC-05.3 counts Sunday to Thursday as 5 working days', () => {
    expect(countWorkingDays('2027-01-17', '2027-01-21')).toBe(5);
  });
  test('AC-05.4 counts a single working day as 1', () => {
    expect(countWorkingDays('2027-01-10', '2027-01-10')).toBe(1);
  });
  test('AC-05.5 never counts a weekend day for any date range', async () => {
    await fc.assert(
      fc.property(dateRange, ({ start, end }) => {
        let calendarDays = 0;
        let expected = 0;
        for (let day = start; day <= end; day = addDays(day, 1)) {
          calendarDays++;
          const weekday = new Date(`${day}T12:00:00Z`).toUTCString().slice(0, 3);
          if (weekday !== 'Fri' && weekday !== 'Sat') expected++;
        }
        const count = countWorkingDays(start, end);
        expect(count).toBe(expected);
        expect(count).toBeLessThanOrEqual(calendarDays);
      }),
    );
  });
  test('gives 0 when the end is before the start', () => {
    expect(countWorkingDays('2027-01-11', '2027-01-07')).toBe(0);
  });
});

describe('splitByYear', () => {
  test('AC-12.4 keeps split parts equal to the whole for any range', async () => {
    await fc.assert(
      fc.property(dateRange, ({ start, end }) => {
        const parts = splitByYear(start, end);
        const years = parts.map((part) => part.year);
        const total = parts.reduce((sum, part) => sum + part.workingDays, 0);
        expect(total).toBe(countWorkingDays(start, end));
        expect(parts.every((part) => part.workingDays >= 1)).toBe(true);
        expect(years).toEqual([...new Set(years)].sort());
        expect(
          years.every((y) => y >= Number(start.slice(0, 4)) && y <= Number(end.slice(0, 4))),
        ).toBe(true);
      }),
    );
  });
  test('leaves out a year that holds only weekend days', () => {
    // 1 and 2 January 2027 are a Friday and a Saturday.
    expect(splitByYear('2026-12-31', '2027-01-02')).toEqual([{ year: 2026, workingDays: 1 }]);
  });
});

describe('isLocalDate', () => {
  test('PROP-6 reads back any valid date unchanged', async () => {
    await fc.assert(
      fc.property(localDate, (date) => {
        expect(isLocalDate(date)).toBe(true);
        expect(addDays(date, 0)).toBe(date);
      }),
    );
  });
  test.each(['2027-02-29', '2027-13-01', '2027-1-1', '07-01-2027', '', null, 20270107])(
    'refuses %p',
    (value) => expect(isLocalDate(value)).toBe(false),
  );
  test('accepts a leap day', () => expect(isLocalDate('2028-02-29')).toBe(true));
});

describe('validateDates', () => {
  test.each([
    ['today', '2026-12-22', '2026-12-22', []],
    ['last allowed day', '2027-12-30', '2027-12-31', []],
    ['past start', '2026-12-21', '2026-12-22', ['start_date']],
    ['end before start', '2027-01-11', '2027-01-07', ['end_date']],
    ['weekend only', '2027-01-15', '2027-01-16', ['start_date', 'end_date']],
    ['too far ahead', '2027-12-30', '2028-01-01', ['end_date']],
    ['past weekend', '2026-12-18', '2026-12-19', ['start_date', 'end_date']],
  ])('%s', (_, start, end, fields) => {
    expect(validateDates(start, end, TODAY).map((error) => error.field)).toEqual(fields);
  });
});

test('writes dates the way messages show them', () => {
  expect(formatDate('2027-01-07')).toBe('7 Jan 2027');
  expect(isWorkingDay('2027-01-08')).toBe(false);
});
