import * as fc from 'fast-check';
import { afterEach, describe, expect, test } from 'vitest';
import type { Preview } from '../../src/api/types';
import {
  formatDate,
  formatPicked,
  formatRange,
  formatTime,
  isDate,
  isPicked,
} from '../../src/format/dates';
import { previewLines } from '../../src/format/preview';
import { count, STATUS_WORDS } from '../../src/format/words';
import { DEFAULT_VIEW, pageCount, readView, SORT_WORDS, writeView } from '../../src/lists/view';

const pad = (n: number, length = 2) => String(n).padStart(length, '0');
const anyDate = fc
  .date({ min: new Date('1900-01-01'), max: new Date('2100-12-31'), noInvalidDate: true })
  .map((date) => date.toISOString().slice(0, 10));

describe('dates', () => {
  const zone = process.env.TZ;
  afterEach(() => {
    if (zone === undefined) delete process.env.TZ;
    else process.env.TZ = zone;
  });

  // The two ends of the world: 14 hours ahead of UTC and 10 hours behind it.
  test.each(['Pacific/Kiritimati', 'Pacific/Honolulu'])(
    'WPROP-3 shows the same date and time on a device in %s',
    (device) => {
      process.env.TZ = device;
      expect(new Date('2027-01-07T12:00:00Z').getDate()).toBe(device.endsWith('i') ? 8 : 7);
      const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
      void fc.assert(
        fc.property(anyDate, (date) => {
          const [day, month, year] = formatDate(date).split(' ');
          const again = `${pad(Number(year), 4)}-${pad(months.indexOf(month!) + 1)}-${pad(Number(day))}`;
          expect(again).toBe(date);
        }),
      );
      expect(formatPicked('2027-01-07')).toBe('Thu 7 Jan 2027');
      expect(formatTime('2026-12-22T04:00:00.000Z')).toBe('22 Dec 2026, 10:00');
      expect(formatTime('2026-12-31T18:05:00.000Z')).toBe('1 Jan 2027, 00:05');
    },
  );

  test('writes a range, and one date when both are the same', () => {
    expect(formatRange('2027-01-07', '2027-01-11')).toBe('7 Jan 2027 to 11 Jan 2027');
    expect(formatRange('2027-01-07', '2027-01-07')).toBe('7 Jan 2027');
  });

  test('knows a real date, and a year that is still being typed', () => {
    expect(['2028-02-29', '2027-02-29', '2027-13-01', '2027-1-1', ''].map(isDate)).toEqual([
      true,
      false,
      false,
      false,
      false,
    ]);
    expect(['0002-01-07', '0202-01-07', '2027-01-07'].map(isPicked)).toEqual([false, false, true]);
  });
});

describe('preview text', () => {
  const part = fc
    .record({
      year: fc.integer({ min: 2026, max: 2028 }),
      working_days: fc.integer({ min: 1, max: 260 }),
      available_before: fc.integer({ min: 0, max: 366 }),
    })
    .map((p) => ({ ...p, available_after: p.available_before - p.working_days }));
  const preview: fc.Arbitrary<Preview> = fc
    .array(part, { minLength: 1, maxLength: 3 })
    .map((parts) => ({ parts, working_days: parts.reduce((n, p) => n + p.working_days, 0) }));

  test('WPROP-4 names every year and says when days are missing', () => {
    void fc.assert(
      fc.property(preview, (value) => {
        const lines = previewLines(value);
        const text = lines.map((line) => line.text).join('\n');
        expect(text).toContain(count(value.working_days, 'working day'));
        for (const { working_days } of value.parts)
          expect(text).toContain(`${working_days} working`);
        const short = value.parts.some((p) => p.available_after < 0);
        expect(text.includes('Not enough days')).toBe(short);
        expect(lines.some((line) => line.short)).toBe(short);
      }),
    );
  });

  test('uses the singular for one day', () => {
    const one = { year: 2027, working_days: 1, available_before: 2, available_after: 1 };
    expect(previewLines({ working_days: 1, parts: [one] })[0]?.text).toBe(
      '1 working day · 1 day left after this',
    );
  });
});

describe('list view', () => {
  const view = fc.record({
    page: fc.integer({ min: 1, max: 999_999 }),
    status: fc.constantFrom('' as const, ...(Object.keys(STATUS_WORDS) as 'pending'[])),
    leaveType: fc.option(fc.integer({ min: 1, max: 999_999 })),
    from: fc.oneof(fc.constant(''), anyDate),
    to: fc.oneof(fc.constant(''), anyDate),
    sort: fc.constantFrom(...(Object.keys(SORT_WORDS) as 'start_date'[])),
  });

  test('WPROP-1 reads back the view it wrote to the page address', () => {
    void fc.assert(
      fc.property(view, (value) => {
        expect(readView(new URLSearchParams(writeView(value).toString()))).toEqual(value);
      }),
    );
  });

  test('WPROP-2 turns wrong values into the defaults', () => {
    const text = fc.oneof(fc.string(), fc.constantFrom('toString', '__proto__', '-1', '1e3', '0'));
    const names = ['page', 'status', 'type', 'from', 'to', 'sort'];
    void fc.assert(
      fc.property(fc.array(text, { minLength: 6, maxLength: 6 }), (values) => {
        const read = readView(new URLSearchParams(names.map((name, i) => [name, values[i]!])));
        expect(readView(writeView(read))).toEqual(read);
        expect(read.page).toBeGreaterThanOrEqual(1);
        expect(Object.keys(SORT_WORDS)).toContain(read.sort);
      }),
    );
    expect(readView(new URLSearchParams('status=toString&page=0&from=soon'))).toEqual(DEFAULT_VIEW);
  });

  test('counts pages', () => {
    expect([0, 1, 20, 21, 25].map((total) => pageCount(total))).toEqual([1, 1, 1, 2, 2]);
  });
});
