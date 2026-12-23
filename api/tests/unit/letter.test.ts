import { expect, test } from '@jest/globals';
import * as fc from 'fast-check';
import { fillLetter, type LetterFields } from '../../src/domain/letter.js';
import { letterFields, personName } from './generators.js';

const complete: LetterFields = {
  decisionDate: '22 Dec 2026',
  employeeName: 'শিরিন আক্তার',
  leaveType: 'Casual',
  startDate: '7 Jan 2027',
  endDate: '11 Jan 2027',
  workingDays: '3',
  deciderName: 'Kamal Hossain',
};
const textOf = (fields: LetterFields): string => {
  const letter = fillLetter(fields);
  if (!letter.ok) throw new Error(`not filled: ${letter.badFields.join()}`);
  return letter.text;
};

test('AC-23.1 never shows a placeholder in a produced letter', () => {
  const text = textOf(complete);
  expect(text).not.toMatch(/\{\{|\}\}/);
  expect(text).toContain(
    'Your Casual leave from 7 Jan 2027 to 11 Jan 2027 (3 working days) has been approved.',
  );
});

test('AC-22.3 keeps any Bangla or English name unchanged in the letter', async () => {
  await fc.assert(
    fc.property(personName, (name) => {
      expect(textOf({ ...complete, employeeName: name })).toContain(`Dear ${name},`);
    }),
  );
});

test('AC-23.3 never leaves a placeholder for any complete values', async () => {
  await fc.assert(
    fc.property(letterFields, (fields) => {
      const text = textOf(fields);
      expect(text).not.toContain('{{');
      for (const value of Object.values(fields)) expect(text).toContain(value);
    }),
  );
});

test('names empty fields and fields that hold braces', () => {
  expect(fillLetter({ ...complete, deciderName: ' ', leaveType: '{{x}}' })).toEqual({
    ok: false,
    badFields: ['leaveType', 'deciderName'],
  });
});

test('keeps a dollar sign in a value as it is', () => {
  expect(textOf({ ...complete, leaveType: '$& $1' })).toContain('Your $& $1 leave');
});
