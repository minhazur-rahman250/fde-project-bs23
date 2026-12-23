import { readFileSync } from 'node:fs';
import path from 'node:path';
import * as fc from 'fast-check';
import { afterEach, describe, expect, test } from 'vitest';
import type { HistoryEntry } from '../src/api/types.js';
import { CALL_LISTS, readCallsView, readLeadsView, writeView } from '../src/lib/views.js';
import { dateText, dhakaClock, dhakaDate, inDigits, timeText } from '../src/words/dates.js';
import type { TextKey } from '../src/words/en.js';
import { historyDetails, historySentence } from '../src/words/history-sentence.js';
import { fill, TEXTS, wordsIn } from '../src/words/words.js';
import { GIVEN } from './fake-api.js';

const RUNS = { numRuns: 500 };
const NOW = new Date('2026-12-10T04:00:00Z');
const keys = Object.keys(TEXTS.en) as TextKey[];
const blanksOf = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();

describe('texts', () => {
  test('has every text in both languages', () => {
    expect(Object.keys(TEXTS.bn).sort()).toEqual([...keys].sort());
    for (const key of keys) {
      expect(TEXTS.bn[key].trim(), key).not.toBe('');
      expect(blanksOf(TEXTS.bn[key]), key).toEqual(blanksOf(TEXTS.en[key]));
      // Every Bangla text is really in Bangla, apart from its blanks.
      expect(TEXTS.bn[key], key).toMatch(/[ঀ-৿]|^\{/);
    }
  });

  test('can say every error in both languages', () => {
    const contract = readFileSync(
      path.join(import.meta.dirname, '../../docs/api/openapi.yaml'),
      'utf8',
    );
    const codesOf = (name: string) =>
      contract
        .split(new RegExp(`^    ${name}:\\r?$`, 'm'))[1]!
        .split(/^ {4}\w/m)[0]!
        .match(/- [A-Z_]+/g)!
        .map((line) => line.slice(2));
    const wanted = [
      ...codesOf('ErrorCode').map((code) => `error.${code}`),
      ...codesOf('FieldCode').map((code) => `field.${code}`),
    ];
    expect(wanted.length).toBeGreaterThan(30);
    for (const key of wanted) {
      expect(TEXTS.en[key as TextKey], key).toBeTruthy();
      expect(TEXTS.bn[key as TextKey], key).toBeTruthy();
    }
  });

  test('fills every blank, whatever people typed', async () => {
    const typed = fc.string({ unit: 'grapheme', maxLength: 20 });
    await fc.assert(
      fc.property(fc.constantFrom(...keys), fc.constantFrom('en', 'bn'), typed, (key, l, name) => {
        const text = TEXTS[l][key];
        const names = blanksOf(text).map((blank) => blank.slice(1, -1));
        const filled = fill(text, Object.fromEntries(names.map((each) => [each, name])));
        expect(filled).toBe(text.split(/\{\w+\}/).join(name));
      }),
      RUNS,
    );
  });
});

describe('dates', () => {
  const own = process.env.TZ;
  afterEach(() => {
    process.env.TZ = own;
  });
  const SUNDAY = '2026-12-13T05:00:00.000Z';

  test('shows dates and digits in Bangla', () => {
    const anotherYear = new Date('2027-01-05T00:00:00Z');
    expect(timeText(SUNDAY, anotherYear, 'bn')).toBe('১৩ ডিসে ২০২৬, ১১:০০');
    expect(timeText(SUNDAY, NOW, 'bn')).toBe('১৩ ডিসে, ১১:০০');
    expect(wordsIn('bn').number(105)).toBe('১০৫');
  });

  test('shows the year only for another year', () => {
    expect(timeText(SUNDAY, NOW, 'en')).toBe('13 Dec, 11:00');
    // Already the next year in Dhaka.
    expect(timeText('2026-12-31T19:00:00Z', NOW, 'en')).toBe('1 Jan 2027, 01:00');
  });

  test('gives the Dhaka date and time to the fields of a form', () => {
    expect(dhakaDate(new Date('2026-12-10T18:00:00Z'))).toBe('2026-12-11');
    expect(dhakaDate(NOW, 7)).toBe('2026-12-17');
    expect(dhakaClock(SUNDAY)).toBe('11:00');
  });

  const moments = fc.date({
    min: new Date('2020-01-01'),
    max: new Date('2099-12-31'),
    noInvalidDate: true,
  });

  test('are the same on a computer in any part of the world', async () => {
    await fc.assert(
      fc.property(
        moments,
        fc.constantFrom('America/New_York', 'Asia/Tokyo', 'UTC', 'Asia/Dhaka'),
        (moment, zone) => {
          process.env.TZ = zone;
          const [day, , year] = dateText(moment, 'en').split(' ');
          const dhaka = new Date(moment.getTime() + 6 * 3_600_000).toISOString();
          expect([Number(day), year]).toEqual([Number(dhaka.slice(8, 10)), dhaka.slice(0, 4)]);
        },
      ),
      RUNS,
    );
  });

  test('have the same numbers in both languages', async () => {
    const numbersIn = (text: string) => text.match(/[\d০-৯]+/g);
    await fc.assert(
      fc.property(moments, (moment) => {
        const when = moment.toISOString();
        const english = numbersIn(timeText(when, NOW, 'en'));
        expect(numbersIn(timeText(when, NOW, 'bn'))).toEqual(
          english!.map((digits) => inDigits(digits, 'bn')),
        );
      }),
      RUNS,
    );
  });
});

describe('views in the address', () => {
  const people = fc.option(fc.uuid(), { nil: null });
  const pages = fc.integer({ min: 1, max: 999_999_999 });

  test('are read as they were written', async () => {
    const callsViews = fc.record({
      list: fc.option(fc.constantFrom(...CALL_LISTS), { nil: null }),
      salespersonId: people,
      page: pages,
    });
    const leadsViews = fc.record({
      q: fc.string({ unit: 'grapheme' }),
      salespersonId: people,
      page: pages,
    });
    await fc.assert(
      fc.property(callsViews, leadsViews, (callsView, leadsView) => {
        const again = (address: URLSearchParams) => new URLSearchParams(address.toString());
        expect(readCallsView(again(writeView(callsView)))).toEqual(callsView);
        expect(readLeadsView(again(writeView(leadsView)))).toEqual(leadsView);
      }),
      RUNS,
    );
  });

  test('leave out what cannot be right', () => {
    const address = new URLSearchParams('list=LATER&salespersonId=me&page=-1');
    expect(readCallsView(address)).toEqual({ list: null, salespersonId: null, page: 1 });
  });
});

describe('history in words', () => {
  const words = { ...wordsIn('en'), time: (moment: string) => timeText(moment, NOW, 'en') };
  const say = (other: Partial<HistoryEntry>) =>
    historySentence({ ...GIVEN, ...other }, 'the school', words);
  const about = { callKind: 'MEETING', dueAt: '2026-12-15T09:00:00.000Z' } as const;

  test('tells who did what, and when', () => {
    expect(say({})).toBe('Rahim gave the school to Jamil, 12 Dec, 09:05');
    expect(say({ kind: 'LEAD_SAVED' })).toBe('Rahim saved the school, 12 Dec, 09:05');
    expect(say({ ...about, kind: 'CALL_PLANNED' })).toBe('Rahim planned a meeting, 12 Dec, 09:05');
  });

  test('tells the time of a call, and the one before a move', () => {
    const details = (other: object) => historyDetails({ ...GIVEN, ...about, ...other }, words);
    expect(details({})[0]).toMatch(/^Planned for Tue 15 Dec/);
    expect(details({ oldDueAt: '2026-12-13T05:00:00.000Z' })[0]).toMatch(
      /^To Tue 15 Dec.*, moved from Sun 13 Dec/,
    );
  });

  test('tells what an edit changed', () => {
    const changes = [{ field: 'phone', from: '01711000000', to: '029988776' }];
    expect(historyDetails({ ...GIVEN, changes }, words)).toEqual([
      'Phone: 01711000000 → 029988776',
    ]);
  });
});
