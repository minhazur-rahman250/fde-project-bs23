import { expect, test } from '@jest/globals';
import { canSee, hasChanges, type LeadDetails } from '../../src/domain/leads.js';

const rina: LeadDetails = {
  name: 'Rina',
  phone: '01711000000',
  source: 'PHONE',
  note: null,
  amount: 50000,
};

test.each([
  [{}, false],
  [{ name: 'Rina Begum' }, true],
  [{ phone: '01711000001' }, true],
  [{ source: 'WEBSITE' as const }, true],
  [{ note: 'Wedding' }, true],
  [{ amount: 60000 }, true],
])('an edit with %p changes the lead: %p', (edit, changed) => {
  expect(hasChanges(rina, { ...rina, ...edit })).toBe(changed);
});

test('shows a lead to its salesperson and the owner only', () => {
  expect(canSee({ id: 'karim', name: 'Karim', role: 'SALESPERSON' }, 'karim')).toBe(true);
  expect(canSee({ id: 'sumi', name: 'Sumi', role: 'SALESPERSON' }, 'karim')).toBe(false);
  expect(canSee({ id: 'farhana', name: 'Farhana', role: 'OWNER' }, 'karim')).toBe(true);
});
