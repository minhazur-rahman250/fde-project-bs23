import { describe, expect, test } from '@jest/globals';
import * as fc from 'fast-check';
import {
  availableDays,
  employeesAbove,
  employeesAboveMessage,
  shortfallAtApproval,
  shortfallAtSubmit,
  shortfallMessage,
} from '../../src/domain/balance.js';
import { findOverlap, overlapMessage, overlaps } from '../../src/domain/overlap.js';
import { decisionRight, deciderRoleFor, nextStatus } from '../../src/domain/states.js';
import { REQUEST_STATUSES } from '../../src/domain/types.js';
import { dateRange } from './generators.js';

const usage = { year: 2027, yearlyDays: 10, approvedDays: 5, pendingDays: 3 };

describe('balance', () => {
  test('holds pending days at submit but not at approval', () => {
    const parts = [{ year: 2027, workingDays: 3 }];
    expect(availableDays(usage)).toBe(2);
    expect(shortfallAtSubmit(parts, [usage])).toEqual({ year: 2027, available: 2, requested: 3 });
    expect(shortfallAtApproval(parts, [usage])).toBeNull();
  });
  test('allows exactly the days that are left', () => {
    expect(shortfallAtSubmit([{ year: 2027, workingDays: 2 }], [usage])).toBeNull();
  });
  test('names the first year that falls short, only when two years are touched', () => {
    const one = [{ year: 2027, workingDays: 4 }];
    const two = [{ year: 2026, workingDays: 4 }, ...one];
    expect(shortfallMessage('Casual', { year: 2027, available: 3, requested: 4 }, one)).toBe(
      'Not enough Casual leave: 3 days available, 4 requested',
    );
    expect(shortfallAtSubmit(two, [usage])?.year).toBe(2026);
    expect(shortfallMessage('Casual', { year: 2026, available: 3, requested: 4 }, two)).toBe(
      'Not enough Casual leave in 2026: 3 days available, 4 requested',
    );
  });
  test('lists everyone above the new yearly days', () => {
    const above = employeesAbove(4, [
      { name: 'Shirin Akter', usedDays: 5 },
      { name: 'Jamal Uddin', usedDays: 4 },
      { name: 'রুবেল মিয়া', usedDays: 6 },
    ]);
    expect(employeesAboveMessage(above)).toBe(
      'These employees already use more days: Shirin Akter (5 days approved or pending), রুবেল মিয়া (6 days approved or pending)',
    );
  });
});

describe('overlap', () => {
  test('PROP-3 is symmetric and a range always overlaps itself', async () => {
    await fc.assert(
      fc.property(dateRange, dateRange, (a, b) => {
        expect(overlaps(a, b)).toBe(overlaps(b, a));
        expect(overlaps(a, a)).toBe(true);
      }),
    );
  });
  test('names the earliest overlapping request', () => {
    const live = [
      { id: 2, start: '2027-01-24', end: '2027-01-25' },
      { id: 1, start: '2027-01-17', end: '2027-01-21' },
    ];
    const found = findOverlap({ start: '2027-01-21', end: '2027-01-24' }, live);
    expect(found?.id).toBe(1);
    expect(overlapMessage(live[1]!)).toBe(
      'This overlaps your request of 17 Jan 2027 to 21 Jan 2027',
    );
    expect(findOverlap({ start: '2027-01-22', end: '2027-01-23' }, live)).toBeNull();
  });
});

describe('states', () => {
  test('PROP-4 only pending can change, and each action has one result', async () => {
    await fc.assert(
      fc.property(
        fc.constantFrom(...REQUEST_STATUSES),
        fc.constantFrom('approve' as const, 'reject' as const, 'cancel' as const),
        (status, action) => {
          const result = { approve: 'approved', reject: 'rejected', cancel: 'cancelled' }[action];
          expect(nextStatus(status, action)).toBe(status === 'pending' ? result : null);
        },
      ),
    );
  });
});

describe('who decides', () => {
  const kamal = { userId: 2, role: 'line_manager' as const, ledTeamId: 3 };
  const nasrin = { userId: 1, role: 'hr_officer' as const, ledTeamId: null };
  const shirin = { userId: 4, role: 'employee' as const, teamId: 3 };

  test('the team lead decides for employees, HR for line managers', () => {
    expect(decisionRight(kamal, shirin)).toBe('allowed');
    expect(decisionRight(nasrin, { userId: 2, role: 'line_manager', teamId: 3 })).toBe('allowed');
    expect(deciderRoleFor('hr_officer')).toBeNull();
  });
  test('refuses everyone else', () => {
    expect(decisionRight(kamal, { userId: 2, role: 'line_manager', teamId: 3 })).toBe(
      'own_request',
    );
    expect(decisionRight(nasrin, shirin)).toBe('not_hr_decision');
    expect(decisionRight(kamal, { ...shirin, teamId: 5 })).toBe('not_found');
    expect(decisionRight({ ...kamal, ledTeamId: null }, { ...shirin, teamId: null })).toBe(
      'not_found',
    );
    expect(decisionRight(kamal, { userId: 9, role: 'line_manager', teamId: 3 })).toBe('not_found');
  });
});
