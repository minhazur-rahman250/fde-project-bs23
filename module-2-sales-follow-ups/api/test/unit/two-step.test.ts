import { randomBytes } from 'node:crypto';
import { describe, expect, test } from '@jest/globals';
import * as fc from 'fast-check';
import { codeAt, KeyBox, matchingStep, stepAt, toBase32 } from '../../src/auth/two-step.js';
import { moments, RUNS } from './generators.js';

/** The key and codes published in RFC 6238, appendix B. */
const RFC_KEY = Buffer.from('12345678901234567890');
const keys = fc.uint8Array({ minLength: 20, maxLength: 20 }).map((bytes) => Buffer.from(bytes));

test('makes the codes of the RFC 6238 examples', () => {
  const codes: [seconds: number, code: string][] = [
    [59, '94287082'],
    [1111111109, '07081804'],
    [1111111111, '14050471'],
    [1234567890, '89005924'],
    [2000000000, '69279037'],
    [20000000000, '65353130'],
  ];
  for (const [seconds, code] of codes) {
    const step = stepAt(new Date(seconds * 1000));
    expect(codeAt(RFC_KEY, step, 8)).toBe(code);
    expect(codeAt(RFC_KEY, step)).toBe(code.slice(2));
  }
});

test('writes a key in base 32', () => {
  expect(toBase32(RFC_KEY)).toBe('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ');
});

describe('properties', () => {
  const secret = randomBytes(32).toString('hex');

  test('opens a hidden key again, but not an altered one', async () => {
    const box = new KeyBox(secret);
    const other = new KeyBox(randomBytes(32).toString('hex'));
    await fc.assert(
      fc.property(keys, fc.nat({ max: 47 }), (key, place) => {
        const hidden = box.close(key);
        expect(box.open(hidden)).toEqual(key);
        expect(() => other.open(hidden)).toThrow();
        const altered = Buffer.from(hidden, 'base64');
        altered[place] = altered[place]! ^ 1;
        expect(() => box.open(altered.toString('base64'))).toThrow();
      }),
      RUNS,
    );
  });

  test('accepts the codes just before and after, and no older ones', async () => {
    await fc.assert(
      fc.property(keys, moments, fc.integer({ min: -1, max: 1 }), (key, now, near) => {
        const code = codeAt(key, stepAt(now) + near);
        const found = matchingStep(key, code, now);
        expect(found).not.toBeNull();
        expect(codeAt(key, found!)).toBe(code);
        const old = codeAt(key, stepAt(now) - 10);
        const isRepeat = [-1, 0, 1].some((step) => codeAt(key, stepAt(now) + step) === old);
        expect(matchingStep(key, old, now) !== null).toBe(isRepeat);
      }),
      RUNS,
    );
  });
});
