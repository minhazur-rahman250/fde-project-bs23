import { readFileSync } from 'node:fs';
import path from 'node:path';
import * as fc from 'fast-check';
import { afterEach, describe, expect, test } from 'vitest';
import type { HistoryEntry } from '../src/api/types.js';
import { readDealsView, STAGES, writeDealsView } from '../src/lib/views.js';
import { amountText, lineAmount, readNumber } from '../src/words/amounts.js';
import {
  dateText,
  dayText,
  inDigits,
  isMonth,
  monthAfter,
  monthText,
  timeText,
} from '../src/words/dates.js';
import type { TextKey } from '../src/words/en.js';
import { historyDetails, historySentence } from '../src/words/history-sentence.js';
import { fill, TEXTS, wordsIn } from '../src/words/words.js';
import { SAVED } from './fake-api.js';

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

  test('names the day and the month', () => {
    expect(dayText(SUNDAY, NOW, 'en')).toBe('Sun 13 Dec');
    expect(dayText('2026-12-31T19:00:00Z', NOW, 'bn')).toBe('শুক্র ১ জানু ২০২৭');
    expect(monthText('2026-12', 'bn')).toBe('ডিসে ২০২৬');
    expect([monthAfter('2026-12', 1), monthAfter('2026-01', -1)]).toEqual(['2027-01', '2025-12']);
    expect(['2026-13', '2026-1', '1999-12', 'now'].filter(isMonth)).toEqual([]);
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

describe('amounts', () => {
  test('shows amounts in the local form in both languages', () => {
    const shown = (taka: number) => [amountText(taka, 'en'), amountText(taka, 'bn')];
    const NBSP = '\u00a0';
    expect(shown(0)).toEqual([`৳${NBSP}0`, `৳${NBSP}০`]);
    expect(shown(1_000)).toEqual([`৳${NBSP}1,000`, `৳${NBSP}১,০০০`]);
    expect(shown(1_20_000)).toEqual([`৳${NBSP}1,20,000`, `৳${NBSP}১,২০,০০০`]);
    expect(shown(1_00_00_000)).toEqual([`৳${NBSP}1,00,00,000`, `৳${NBSP}১,০০,০০,০০০`]);
  });

  test('are read as they are shown', async () => {
    const taka = fc.integer({ min: 0, max: 999_999_999_999 });
    await fc.assert(
      fc.property(taka, fc.constantFrom('en', 'bn'), (amount, language) => {
        expect(readNumber(amountText(amount, language))).toBe(amount);
      }),
      RUNS,
    );
  });

  test('that cannot be read count as nothing', () => {
    expect(readNumber(' ')).toBeNaN();
    expect(['two', '1.5', '-3', '1e3'].map(readNumber)).toEqual([0, 0, 0, 0]);
    expect([lineAmount(1500, '২'), lineAmount(1500, ''), lineAmount(1500, 'x')]).toEqual([
      3000, 0, 0,
    ]);
  });
});

describe('views in the address', () => {
  const months = fc
    .tuple(fc.integer({ min: 2000, max: 2098 }), fc.integer({ min: 0, max: 11 }))
    .map(([year, month]) => monthAfter(`${year}-01`, month));

  test('are read as they were written', async () => {
    const views = fc.record({
      q: fc.string({ unit: 'grapheme' }),
      stage: fc.option(fc.constantFrom(...STAGES), { nil: null }),
      wonIn: fc.option(months, { nil: null }),
      page: fc.integer({ min: 1, max: 999_999_999 }),
    });
    await fc.assert(
      fc.property(views, (view) => {
        const address = new URLSearchParams(writeDealsView(view).toString());
        expect(readDealsView(address)).toEqual(view);
      }),
      RUNS,
    );
  });

  test('leave out what cannot be right', () => {
    const address = new URLSearchParams('stage=LATER&wonIn=2026-13&page=-1');
    expect(readDealsView(address)).toEqual({ q: '', stage: null, wonIn: null, page: 1 });
  });
});

describe('history in words', () => {
  const words = { ...wordsIn('en'), time: (moment: string) => timeText(moment, NOW, 'en') };
  const say = (other: Partial<HistoryEntry>) => historySentence({ ...SAVED, ...other }, words);
  const quotation = { id: 'q', number: 2 };

  test('tells who did what, and when', () => {
    expect(say({})).toBe('Rafiq saved the deal, 1 Dec, 09:05');
    expect(say({ kind: 'APPROVED', quotation })).toBe('Rafiq approved version 2, 1 Dec, 09:05');
  });

  test('tells that time did an expiry, not a person', () => {
    expect(say({ kind: 'EXPIRED', actor: null, quotation })).toBe(
      'Version 2 expired, 1 Dec, 09:05',
    );
  });

  test('tells the quantities that changed', () => {
    const changes = [{ field: 'Sofa', from: '0', to: '2' }];
    const entry = { ...SAVED, kind: 'QUOTATION_CHANGED', quotation, changes } as const;
    expect(historyDetails(entry, words)).toEqual(['Sofa: 0 → 2']);
    expect(historyDetails(entry, wordsIn('bn'))).toEqual(['Sofa: ০ → ২']);
  });
});
