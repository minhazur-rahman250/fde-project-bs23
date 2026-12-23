import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import { eq } from 'drizzle-orm';
import { entitlements } from '../../src/database/schema.js';
import { TestApi, badFields, type Who } from './harness.js';

let api: TestApi;
beforeAll(async () => void (api = await TestApi.start()));
beforeEach(() => api.reset());
afterAll(() => api.stop());

const approve = (who: Who, id: number, comment?: unknown) =>
  api
    .as(who)
    .post(`/leave-requests/${id}/approve`, comment === undefined ? undefined : { comment });
const reject = (who: Who, id: number, comment?: unknown) =>
  api.as(who).post(`/leave-requests/${id}/reject`, { comment });
const queue = async (who: Who, query = '') =>
  (await api.as(who).get(`/approvals${query}`)).body.items;
const ids = (items: { id: number }[]) => items.map((item) => item.id);
const shirins = () => api.pending('shirin', '2027-01-07', '2027-01-11');

describe('US-06 balance follows the decision', () => {
  test('AC-06.1 keeps the balance unchanged while a request is pending', async () => {
    await shirins();
    expect(await api.balance('shirin')).toMatchObject({ balance: 10, available: 7 });
  });
  test('AC-06.2 reduces the balance when a request is approved', async () => {
    await approve('kamal', (await shirins()).id);
    expect(await api.balance('shirin')).toMatchObject({ balance: 7, available: 7 });
  });
  test('AC-06.3 releases held days when a request is rejected or cancelled', async () => {
    await api.rejected('shirin', '2027-01-07', '2027-01-11');
    expect(await api.balance('shirin')).toMatchObject({ balance: 10, available: 10 });
    await api.cancelled('shirin', '2027-01-07', '2027-01-11');
    expect(await api.balance('shirin')).toMatchObject({ balance: 10, available: 10 });
  });
  test('AC-12.2 charges each year for its own working days', async () => {
    await api.approved('shirin', '2026-12-28', '2027-01-03');
    expect((await api.balance('shirin', 2026)).balance).toBe(6);
    expect((await api.balance('shirin', 2027)).balance).toBe(9);
  });
});

describe('US-15 queue', () => {
  test('AC-15.1 lists pending team requests first', async () => {
    const first = await api.pending('shirin', '2027-01-10', '2027-01-10');
    const decided = [
      await api.approved('shirin', '2027-01-11', '2027-01-11'),
      await api.rejected('rubel', '2027-01-12', '2027-01-12'),
      await api.approved('rubel', '2027-01-13', '2027-01-13'),
    ];
    api.clock.moveBy(60_000);
    const last = await api.pending('rubel', '2027-01-14', '2027-01-14');
    await api.cancelled('rubel', '2027-01-17', '2027-01-17');
    const expected = [first.id, last.id, ...ids(decided).reverse()];
    expect(ids(await queue('kamal'))).toEqual(expected);
    expect(ids(await queue('kamal', '?status=pending'))).toEqual([first.id, last.id]);
    expect(await queue('kamal', '?status=cancelled')).toHaveLength(1);
  });
  test("AC-15.2 lists only the manager's own team", async () => {
    await api.pending('jamal', '2027-01-10', '2027-01-10');
    expect(await queue('kamal')).toEqual([]);
    expect(await queue('farida')).toHaveLength(1);
  });
  test('refuses the queue to an employee', async () => {
    expect((await api.as('shirin').get('/approvals')).status).toBe(403);
  });
});

describe('US-16 approve', () => {
  test('AC-16.1 approves a team request and reduces the balance', async () => {
    const answer = await approve('kamal', (await shirins()).id);
    expect(answer.status).toBe(200);
    expect(answer.body).toMatchObject({
      status: 'approved',
      decision: {
        outcome: 'approved',
        decider: { id: api.id('kamal'), name: 'Kamal Hossain' },
        comment: null,
        decided_at: api.clock.now().toISOString(),
      },
    });
    expect((await api.balance('shirin')).balance).toBe(7);
  });
  test('AC-16.2 saves an approval comment', async () => {
    const { id } = await shirins();
    await approve('kamal', id, 'Enjoy the wedding');
    const seen = await api.as('shirin').get(`/leave-requests/${id}`);
    expect(seen.body.decision.comment).toBe('Enjoy the wedding');
  });
  test('takes an empty comment as none and refuses one over 500 characters', async () => {
    const { id } = await shirins();
    const long = await approve('kamal', id, 'x'.repeat(501));
    expect(long.body.errors).toEqual([
      { field: 'comment', message: 'The comment can be at most 500 characters.' },
    ]);
    expect((await approve('kamal', id, '  ')).body.decision.comment).toBeNull();
  });
});

describe('US-17 reject', () => {
  test('AC-17.1 rejects a request with a comment', async () => {
    const { id } = await shirins();
    const comment = 'Line target week; please choose February';
    const answer = await reject('kamal', id, comment);
    expect([answer.status, answer.body.status]).toEqual([200, 'rejected']);
    const seen = await api.as('shirin').get(`/leave-requests/${id}`);
    expect(seen.body.decision.comment).toBe(comment);
    expect((await api.balance('shirin')).balance).toBe(10);
  });
  test('AC-17.2 refuses a rejection without a comment', async () => {
    const { id } = await shirins();
    for (const comment of ['', '  ', undefined, null]) {
      const answer = await reject('kamal', id, comment);
      expect(answer.status).toBe(422);
      expect(answer.body.errors).toEqual([
        { field: 'comment', message: 'A comment is required to reject.' },
      ]);
    }
    expect(await api.status(id)).toBe('pending');
  });
});

describe('US-18 only my own team, never myself', () => {
  test('AC-02.1 refuses approval by an employee', async () => {
    const { id } = await api.pending('rubel', '2027-01-10', '2027-01-10');
    expect((await approve('shirin', id)).status).toBe(403);
    expect(await api.status(id)).toBe('pending');
  });
  test("AC-18.1 refuses approval of another team's request", async () => {
    const { id } = await api.pending('jamal', '2027-01-10', '2027-01-10');
    expect((await approve('kamal', id)).status).toBe(404);
    expect(await api.status(id)).toBe('pending');
  });
  test("AC-18.2 refuses approval of one's own request", async () => {
    const { id } = await api.pending('kamal', '2027-01-10', '2027-01-10');
    const answer = await approve('kamal', id);
    expect(answer.status).toBe(403);
    expect(answer.body.message).toBe('You cannot decide your own request.');
    expect(await api.status(id)).toBe('pending');
  });
  test("AC-18.3 keeps a manager's own request out of their team list", async () => {
    await api.pending('kamal', '2027-01-10', '2027-01-10');
    expect(await queue('kamal')).toEqual([]);
  });
});

describe('US-19 decisions stay safe', () => {
  test('AC-19.1 refuses a second decision on the same request', async () => {
    const { id } = await api.approved('shirin', '2027-01-07', '2027-01-11');
    const answer = await approve('kamal', id);
    expect(answer.status).toBe(409);
    expect(answer.body.message).toBe('This request is already approved.');
    expect((await reject('kamal', id, 'no')).status).toBe(409);
    expect((await api.balance('shirin')).balance).toBe(7);
  });
  test('AC-19.2 refuses a decision on a cancelled request', async () => {
    const { id } = await api.cancelled('shirin', '2027-01-07', '2027-01-11');
    expect((await approve('kamal', id)).status).toBe(409);
    expect(await api.status(id)).toBe('cancelled');
  });
  test('AC-19.4 rechecks the balance at approval', async () => {
    const { id } = await shirins();
    // The API never allows this state, so the test writes it directly.
    await api.database.db
      .update(entitlements)
      .set({ yearlyDays: 2 })
      .where(eq(entitlements.year, 2027));
    const answer = await approve('kamal', id);
    expect(answer.status).toBe(409);
    expect(answer.body.message).toBe('Not enough Casual leave: 2 days available, 3 requested');
    expect(await api.status(id)).toBe('pending');
  });
});

describe('US-20 HR decides for line managers', () => {
  test("AC-20.1 lets HR approve a line manager's request", async () => {
    const { id } = await api.pending('kamal', '2027-01-10', '2027-01-10');
    const answer = await approve('nasrin', id);
    expect([answer.status, answer.body.status]).toEqual([200, 'approved']);
    expect(answer.body.decision.decider.name).toBe('Nasrin Sultana');
  });
  test('AC-20.2 refuses HR approval of a staff request', async () => {
    const { id } = await shirins();
    const answer = await approve('nasrin', id);
    expect(answer.status).toBe(403);
    expect(answer.body.message).toBe('The line manager decides this request.');
    expect(await api.status(id)).toBe('pending');
  });
  test('AC-20.3 lists pending manager requests first for HR', async () => {
    await api.approved('kamal', '2027-01-10', '2027-01-10');
    await api.rejected('farida', '2027-01-10', '2027-01-10');
    await shirins();
    const kamals = await api.pending('kamal', '2027-01-12', '2027-01-12');
    const faridas = await api.pending('farida', '2027-01-12', '2027-01-12');
    const items = await queue('nasrin');
    expect(items).toHaveLength(4);
    expect(ids(items).slice(0, 2)).toEqual([kamals.id, faridas.id]);
  });
});

test('checks the comment before the request, as the order of checks says', async () => {
  expect(badFields((await reject('kamal', 9999, '')).body)).toEqual(['comment']);
  expect((await reject('kamal', 9999, 'no')).status).toBe(404);
});
