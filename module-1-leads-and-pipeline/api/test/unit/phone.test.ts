import { describe, expect, test } from '@jest/globals';
import * as fc from 'fast-check';
import { toPhoneSearch, toStandardPhone } from '../../src/domain/phone.js';
import { RUNS, typedPhones } from './generators.js';

describe('standard phone', () => {
  test('reduces every typed form to one standard phone', () => {
    const forms = [
      '01711000000',
      '01711-000000',
      '01711 000 000',
      '8801711000000',
      '+880 1711-000000',
    ];
    for (const typed of forms) expect(toStandardPhone(typed)).toBe('01711000000');
  });

  test('gives one standard phone for any typed form', async () => {
    await fc.assert(
      fc.property(typedPhones, ({ phone, typed }) => {
        const once = toStandardPhone(typed);
        expect(once).toBe(phone);
        expect(toStandardPhone(once!)).toBe(phone);
      }),
      RUNS,
    );
  });

  test('reads a phone typed in Bangla digits', () => {
    expect(toStandardPhone('০১৭১১০০০০০০')).toBe('01711000000');
  });

  test('refuses a phone that is too short', () => {
    expect(toStandardPhone('0171100000')).toBeNull();
  });

  test('refuses a phone that is too long', () => {
    expect(toStandardPhone('017110000000')).toBeNull();
  });

  test('refuses a number outside the mobile range', () => {
    expect(toStandardPhone('01211000000')).toBeNull();
  });

  test('accepts the lowest mobile range', () => {
    expect(toStandardPhone('01311000000')).toBe('01311000000');
  });

  test.each(['1711000000', '(01711) 000000', '', '+01711000000', '01711o00000'])(
    'refuses %p',
    (typed) => expect(toStandardPhone(typed)).toBeNull(),
  );
});

describe('phone search', () => {
  test.each([
    ['01711', '01711'],
    ['0171-1', '01711'],
    ['+880 1711', '01711'],
    ['8801711', '01711'],
    ['০১৭১১', '01711'],
    ['88', '88'],
    [' 000 ', '000'],
  ])('reads %p as %p', (typed, digits) => expect(toPhoneSearch(typed)).toBe(digits));

  test.each(['Rina', 'Rina 01711', '%', '', '-', '+', '+88', '017+11'])(
    'does not take %p for a phone',
    (typed) => expect(toPhoneSearch(typed)).toBeNull(),
  );

  test('finds a phone by any typed form of it', async () => {
    await fc.assert(
      fc.property(typedPhones, ({ phone, typed }) => {
        expect(phone).toContain(toPhoneSearch(typed)!);
        expect(toPhoneSearch(typed)).toHaveLength(11);
      }),
      RUNS,
    );
  });
});
