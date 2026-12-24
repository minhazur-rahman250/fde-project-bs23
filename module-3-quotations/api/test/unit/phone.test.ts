import { describe, expect, test } from '@jest/globals';
import * as fc from 'fast-check';
import { toPhoneSearch, toStandardPhone } from '../../src/domain/phone.js';
import { phones, RUNS, typedPhones } from './generators.js';

describe('examples', () => {
  test.each([
    ['01711-000000', '01711000000'],
    ['+880 1711 000000', '01711000000'],
    ['০১৭১১০০০০০০', '01711000000'],
    ['(02) 9988776', '029988776'],
    ['01211000000', null],
    ['0171100000', null],
    ['999', null],
    ['school', null],
  ])('reads %p as %p', (typed, standard) => {
    expect(toStandardPhone(typed)).toBe(standard);
  });

  test.each([
    ['+880 1711', '01711'],
    ['+88', null],
    ['০১৭', '017'],
    ['20 shirts', null],
  ])('looks for %p as %p', (typed, digits) => {
    expect(toPhoneSearch(typed)).toBe(digits);
  });
});

describe('properties', () => {
  test('reduces every way of writing a phone to one', async () => {
    await fc.assert(
      fc.property(typedPhones, ({ phone, typed }) => {
        expect(toStandardPhone(typed)).toBe(phone);
        expect(phone).toContain(toPhoneSearch(typed));
      }),
      RUNS,
    );
  });

  test('leaves a standard phone as it is', async () => {
    await fc.assert(
      fc.property(phones, (phone) => {
        expect(toStandardPhone(phone)).toBe(phone);
        expect(toStandardPhone(toStandardPhone(phone)!)).toBe(phone);
      }),
      RUNS,
    );
  });
});
