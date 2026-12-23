import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import { eq } from 'drizzle-orm';
import * as fc from 'fast-check';
import { users } from '../../src/database/schema.js';
import { addDays } from '../../src/domain/dates.js';
import { TestApi } from './harness.js';

const postgresUrl = process.env.TEST_DATABASE_URL || undefined;
const databases: [string, string | undefined][] = [['PGlite', undefined]];
// PGlite has one connection, so only a real server proves the lock itself (NFR-API-20).
if (postgresUrl) databases.push(['PostgreSQL', postgresUrl]);

describe.each(databases)('on %s', (name, url) => {
  let api: TestApi;
  beforeAll(async () => void (api = await TestApi.start({ postgresUrl: url })));
  beforeEach(() => api.reset());
  afterAll(() => api.stop());

  test('AC-10.4 never lets two simultaneous requests exceed the balance', async () => {
    await api.approved('shirin', '2027-02-07', '2027-02-15');
    for (let round = 0; round < 5; round++) {
      const answers = await Promise.all([
        api.apply('shirin', '2027-01-10', '2027-01-12'),
        api.apply('shirin', '2027-01-17', '2027-01-19'),
      ]);
      expect(answers.map((answer) => answer.status).sort()).toEqual([201, 409]);
      expect((await api.balance('shirin')).available).toBe(0);
      const saved = answers.find((answer) => answer.status === 201)!;
      await api.as('shirin').post(`/leave-requests/${saved.body.id}/cancel`);
    }
  });

  test('AC-19.3 settles a simultaneous approve and cancel safely', async () => {
    for (let round = 0; round < 5; round++) {
      const day = addDays('2027-01-10', round * 7);
      const { id } = await api.pending('rubel', day, day);
      const before = (await api.balance('rubel')).balance;
      const answers = await Promise.all([
        api.as('kamal').post(`/leave-requests/${id}/approve`),
        api.as('rubel').post(`/leave-requests/${id}/cancel`),
      ]);
      expect(answers.map((answer) => answer.status).sort()).toEqual([200, 409]);
      const approved = (await api.status(id)) === 'approved';
      expect(answers[0].status === 200).toBe(approved);
      expect((await api.balance('rubel')).balance).toBe(before - (approved ? 1 : 0));
    }
  });

  test('never saves a request above yearly days that HR lowers at the same moment', async () => {
    for (let round = 0; round < 5; round++) {
      await api.reset();
      await Promise.all([
        api.apply('shirin', '2027-01-10', '2027-01-14'),
        api.as('nasrin').put('/leave-types/1/entitlements/2027', { yearly_days: 3 }),
      ]);
      expect((await api.balance('shirin')).available).toBeGreaterThanOrEqual(0);
    }
  });

  if (name === 'PostgreSQL') {
    test('answers 409 when the lock takes longer than 5 seconds', async () => {
      await api.database.db.transaction(async (tx) => {
        await tx
          .select()
          .from(users)
          .where(eq(users.id, api.id('shirin')))
          .for('update');
        const answer = await api.apply('shirin', '2027-01-10', '2027-01-10');
        expect(answer.status).toBe(409);
        expect(answer.body.message).toBe('Another change to this leave is in progress. Try again.');
      });
      expect(await api.requestCount()).toBe(0);
    });
  } else {
    test('PROP-7 keeps available days at zero or above for any sequence of actions', async () => {
      const step = fc.record({
        action: fc.constantFrom('apply', 'approve', 'reject', 'cancel'),
        offset: fc.integer({ min: 0, max: 60 }),
        length: fc.integer({ min: 0, max: 8 }),
        id: fc.integer({ min: 1, max: 8 }),
      });
      await fc.assert(
        fc.asyncProperty(fc.array(step, { minLength: 3, maxLength: 12 }), async (steps) => {
          await api.reset();
          for (const { action, offset, length, id } of steps) {
            const start = addDays('2026-12-23', offset);
            if (action === 'apply') await api.apply('shirin', start, addDays(start, length));
            else {
              const who = action === 'cancel' ? 'shirin' : 'kamal';
              await api.as(who).post(`/leave-requests/${id}/${action}`, { comment: 'ok' });
            }
            for (const year of [2026, 2027]) {
              expect((await api.balance('shirin', year)).available).toBeGreaterThanOrEqual(0);
            }
          }
        }),
        { numRuns: 25 },
      );
    });
  }
});
