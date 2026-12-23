import * as fc from 'fast-check';
import { afterEach, describe, expect, test } from 'vitest';
import { formatDate, formatTaka, formatTime, readAmount } from '../src/lib/format.js';
import { historySentence } from '../src/lib/history-sentence.js';
import { EVERYTHING, isFiltered, readView, writeView } from '../src/lib/list-view.js';
import { KARIM, MOVED, SUMI } from './fake-api.js';
import { amounts, listViews, RUNS } from './generators.js';

const NOW = new Date('2026-12-09T04:00:00Z');

describe('taka', () => {
  test('groups taka amounts the South Asian way', () => {
    expect([140000, 50000, 999].map(formatTaka)).toEqual(['৳ 1,40,000', '৳ 50,000', '৳ 999']);
  });

  test('shows zero and the largest amount', () => {
    expect([0, 999_999_999].map(formatTaka)).toEqual(['৳ 0', '৳ 99,99,99,999']);
  });

  test('keeps every digit, in a last group of three and others of two', async () => {
    await fc.assert(
      fc.property(amounts, (amount) => {
        const text = formatTaka(amount).slice(2);
        expect(text.replaceAll(',', '')).toBe(String(amount));
        expect(text).toMatch(/^\d{1,3}$|^\d{1,2}(,\d{2})*,\d{3}$/);
      }),
      RUNS,
    );
  });

  test('reads back every amount it shows', async () => {
    await fc.assert(
      fc.property(amounts, (amount) => {
        expect(readAmount(formatTaka(amount).slice(2))).toBe(amount);
      }),
      RUNS,
    );
  });

  test.each([
    ['1,40,000', 140000],
    [' 50 000 ', 50000],
    ['৫০০০০', 50000],
    ['99.50', null],
    ['-500', null],
    ['', null],
    ['fifty', null],
  ])('reads the typed amount %j as %j', (typed, amount) => expect(readAmount(typed)).toBe(amount));
});

describe.each(['America/New_York', 'Asia/Tokyo'])('dates on a computer in %s', (zone) => {
  const own = process.env.TZ;
  afterEach(() => {
    process.env.TZ = own;
  });

  test('are Dhaka dates', () => {
    process.env.TZ = zone;
    expect(new Date(NOW).getHours()).not.toBe(10);
    expect(formatDate('2026-12-02T04:00:00Z')).toBe('2 Dec 2026');
    expect(formatDate('2026-12-02T18:30:00Z')).toBe('3 Dec 2026');
    expect(formatTime('2026-12-03T05:20:00Z', NOW)).toBe('3 Dec, 11:20');
    expect(formatTime('2026-12-02T18:05:00Z', NOW)).toBe('3 Dec, 00:05');
    expect(formatTime('2025-12-03T05:20:00Z', NOW)).toBe('3 Dec 2025, 11:20');
    // Already the next year in Dhaka.
    expect(formatTime('2026-12-31T19:00:00Z', NOW)).toBe('1 Jan 2027, 01:00');
  });
});

describe('history in words', () => {
  const say = (other: object) => historySentence({ ...MOVED, ...other }, 'Rina', NOW);

  test('tells moves, reasons and hand-overs', () => {
    expect(say({})).toBe('Karim moved Rina to Proposal sent, 3 Dec, 11:20');
    expect(say({ toStep: 'LOST', lostReason: 'TOO_EXPENSIVE' })).toBe(
      'Karim moved Rina to Lost, 3 Dec, 11:20. Reason: Too expensive',
    );
    const other = { toStep: 'LOST', lostReason: 'OTHER', lostReasonText: 'Moved abroad' };
    expect(say(other)).toBe('Karim moved Rina to Lost, 3 Dec, 11:20. Reason: Moved abroad');
    const handOver = { toStep: null, fromSalesperson: KARIM, toSalesperson: SUMI };
    expect(say({ ...handOver, actor: { id: 'f', name: 'Farhana' } })).toBe(
      'Farhana gave Rina from Karim to Sumi, 3 Dec, 11:20',
    );
  });
});

describe('the list view in the address', () => {
  test('comes back the same', async () => {
    await fc.assert(
      fc.property(listViews, (view) => {
        expect(readView(new URLSearchParams(writeView(view).toString()))).toEqual(view);
      }),
      RUNS,
    );
  });

  test('ignores wrong values', () => {
    const wrong = 'step=Sold&waiting=yes&salespersonId=karim&page=abc';
    expect(readView(new URLSearchParams(wrong))).toEqual(EVERYTHING);
    expect(readView(new URLSearchParams('step=toString&page=0'))).toEqual(EVERYTHING);
    expect(writeView(EVERYTHING).toString()).toBe('');
  });

  test('knows when something is filtered', () => {
    expect(isFiltered({ ...EVERYTHING, page: 2, q: ' ' })).toBe(false);
    expect(isFiltered({ ...EVERYTHING, waiting: true })).toBe(true);
  });
});
