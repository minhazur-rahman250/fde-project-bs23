import { describe, expect, test } from '@jest/globals';
import * as fc from 'fast-check';
import type { ErrorBody } from '../../src/common/errors.js';
import { calls } from '../../src/database/schema.js';
import { startOfDay, startOfWeek } from '../../src/domain/dhaka.js';
import type { SalespersonView } from '../../src/salespeople/salespeople.bodies.js';
import { moments } from '../unit/generators.js';
import { wrongFields, type Seller } from './test-api.js';
import { useApi } from './use-api.js';

const api = useApi();
const SUNDAY = '2026-12-13 11:00';

describe('hand-over', () => {
  test('hands over a lead with its planned calls', async () => {
    const { id } = await api().lead('sumi');
    const call = await api().planned('sumi', id, SUNDAY);
    api().clock.set('2026-12-14 09:00');
    await api().planned('sumi', id, '2026-12-15 11:00');
    const { status, body } = await api().handOver(id, 'jamil');
    expect(status).toBe(200);
    expect(body.salesperson.name).toBe('Jamil');
    expect((await api().list('jamil', 'OVERDUE')).items.map((item) => item.id)).toEqual([call.id]);
    expect((await api().list('jamil', 'UPCOMING')).items).toHaveLength(1);
    expect((await api().list('sumi', 'OVERDUE')).counts).toMatchObject({ OVERDUE: 0, UPCOMING: 0 });
    expect((await api().done('jamil', call.id)).status).toBe(200);
  });

  test('leaves finished calls with who did them', async () => {
    const { id } = await api().lead('sumi');
    const call = await api().planned('sumi', id, SUNDAY);
    await api().done('sumi', call.id);
    await api().handOver(id, 'jamil');
    const [done] = await api().callsOf(id, 'jamil');
    expect(done).toMatchObject({ state: 'DONE', salesperson: { name: 'Sumi' } });
  });

  test('refuses a hand-over that clashes and lists the calls', async () => {
    const school = await api().lead('sumi');
    const club = await api().lead('jamil', { name: 'Green Club' });
    await api().planned('sumi', school.id, SUNDAY);
    await api().planned('sumi', school.id, '2026-12-14 11:00');
    await api().planned('jamil', club.id, SUNDAY);
    const cancelled = await api().planned('jamil', club.id, '2026-12-14 11:00');
    await api().cancel('jamil', cancelled.id);
    const before = await api().callsOf(school.id);
    const answer = await api().handOver<ErrorBody>(school.id, 'jamil');
    expect(answer.status).toBe(409);
    expect(answer.body).toMatchObject({ code: 'CALLS_CLASH' });
    expect(answer.body.clashes).toEqual([
      { dueAt: '2026-12-13T05:00:00.000Z', lead: { id: club.id, name: 'Green Club' } },
    ]);
    expect(await api().callsOf(school.id)).toEqual(before);
    expect((await api().leads('sumi')).total).toBe(1);
  });

  test('refuses a hand-over to the same or an inactive salesperson', async () => {
    const { id } = await api().lead('sumi');
    const same = await api().handOver<ErrorBody>(id, 'sumi');
    expect(wrongFields(same)).toEqual({ salespersonId: 'SAME_SALESPERSON' });
    await api().as('rahim').post(`/salespeople/${api().ids.jamil}/deactivate`);
    for (const to of ['jamil', 'rahim'] as const) {
      const answer = await api().handOver<ErrorBody>(id, to);
      expect(answer.status).toBe(422);
      expect(wrongFields(answer)).toEqual({ salespersonId: 'CHOOSE_SALESPERSON' });
    }
    const none = await api().as('rahim').post(`/leads/${id}/hand-over`, {});
    expect(wrongFields(none)).toEqual({ salespersonId: 'REQUIRED' });
  });
});

/** Saves calls straight into the database, as many as a week's work needs. */
async function addCalls(who: Seller, leadId: string, made: Partial<typeof calls.$inferInsert>[]) {
  const rows = made.map((call, minute) => ({
    leadId,
    salespersonId: api().ids[who],
    kind: 'CALL' as const,
    dueAt: new Date(Date.parse('2026-12-08T05:00:00Z') + minute * 60_000),
    note: 'About sizes',
    ...call,
  }));
  if (rows.length > 0) await api().database.db.insert(calls).values(rows);
}
const many = <T>(count: number, value: T): T[] => Array.from({ length: count }, () => value);

describe('numbers', () => {
  const DONE = { state: 'DONE' as const, outcome: 'Fine' };

  test('counts overdue and done calls for each salesperson', async () => {
    const mine = await api().lead('jamil');
    const hers = await api().lead('sumi');
    const today = { ...DONE, finishedAt: api().clock.now() };
    const lastWeek = { ...DONE, finishedAt: new Date('2026-12-05T17:59:59Z') };
    await addCalls('jamil', mine.id, [...many(4, {}), ...many(6, today), ...many(2, lastWeek)]);
    await addCalls('sumi', hers.id, many(11, today));
    await api().planned('sumi', hers.id, SUNDAY);
    expect(await api().numbers()).toEqual({ Jamil: [4, 6], Sumi: [0, 11] });
  });

  test('credits a done call to who did it', async () => {
    const { id } = await api().lead('sumi');
    const call = await api().planned('sumi', id, SUNDAY);
    await api().done('sumi', call.id);
    await api().handOver(id, 'jamil');
    expect(await api().numbers()).toEqual({ Jamil: [0, 0], Sumi: [0, 1] });
    const bySumi = `&salespersonId=${api().ids.sumi}`;
    expect((await api().list('rahim', 'DONE_THIS_WEEK', bySumi)).total).toBe(1);
    // An inactive salesperson stays in the numbers while there is work of this week.
    await api().as('rahim').post(`/salespeople/${api().ids.sumi}/deactivate`);
    await api().as('rahim').post(`/salespeople/${api().ids.jamil}/deactivate`);
    expect(await api().numbers()).toEqual({ Sumi: [0, 1] });
  });

  test('counts the same as going through every call', async () => {
    const leadOf = {
      sumi: (await api().lead('sumi')).id,
      jamil: (await api().lead('jamil')).id,
    };
    const made = fc.record({
      who: fc.constantFrom('sumi' as const, 'jamil' as const),
      state: fc.constantFrom('PLANNED' as const, 'DONE' as const, 'CANCELLED' as const),
      dueAt: moments.map((moment) => new Date(Math.floor(moment.getTime() / 60_000) * 60_000)),
      finishedAt: moments,
    });
    const week = fc.uniqueArray(made, {
      maxLength: 30,
      selector: ({ who, dueAt }) => `${who} ${dueAt.getTime()}`,
    });
    await fc.assert(
      fc.asyncProperty(week, moments, async (all, now) => {
        await api().store.asOwner('truncate history_entries, calls');
        for (const { who, state, dueAt, finishedAt } of all) {
          const finished = state !== 'PLANNED' && { outcome: 'Fine', finishedAt };
          await addCalls(who, leadOf[who], [{ state, dueAt, ...finished }]);
        }
        jestClock(now);
        const count = (who: Seller): [number, number] => [
          all.filter((c) => c.who === who && c.state === 'PLANNED' && c.dueAt < startOfDay(now))
            .length,
          all.filter((c) => c.who === who && c.state === 'DONE' && c.finishedAt >= startOfWeek(now))
            .length,
        ];
        expect(await api().numbers()).toEqual({ Jamil: count('jamil'), Sumi: count('sumi') });
      }),
      { numRuns: 60 },
    );
  });

  const jestClock = (moment: Date) => {
    const text = new Date(moment.getTime() + 6 * 3_600_000).toISOString();
    api().clock.set(text.slice(0, 16).replace('T', ' '));
  };
});

describe('salespeople', () => {
  const TANIA = { name: 'Tania', email: 'Tania@acme.test', password: 'Cotton&Thread7' };
  const change = (who: Seller, to: 'activate' | 'deactivate') =>
    api().as('rahim').post(`/salespeople/${api().ids[who]}/${to}`);

  test('adds a salesperson who can sign in', async () => {
    const added = await api().as('rahim').post<SalespersonView>('/salespeople', TANIA);
    expect(added.status).toBe(201);
    const token = await api().tokenOf('tania', TANIA.password);
    expect((await api().withToken(token).get('/me')).body).toMatchObject({
      name: 'Tania',
      role: 'SALESPERSON',
    });
    const { body } = await api().as('rahim').get<SalespersonView[]>('/salespeople');
    expect(body.map(({ name }) => name)).toEqual(['Jamil', 'Sumi', 'Tania']);
    expect(body[2]).toEqual({ ...added.body, email: 'tania@acme.test' });
  });

  test('names every wrong field of a salesperson', async () => {
    const wrong = { name: '', email: 'tania', password: 'password123' };
    const answer = await api().as('rahim').post('/salespeople', wrong);
    expect(wrongFields(answer)).toEqual({
      name: 'REQUIRED',
      email: 'NOT_AN_EMAIL',
      password: 'WELL_KNOWN',
    });
  });

  test('refuses an email that is already used', async () => {
    const twin = { ...TANIA, email: 'Sumi@Acme.test' };
    const answer = await api().as('rahim').post('/salespeople', twin);
    expect(answer.status).toBe(409);
    expect(answer.body).toMatchObject({ code: 'EMAIL_USED' });
  });

  test('refuses to deactivate a salesperson with planned calls', async () => {
    const { id } = await api().lead('sumi');
    await api().planned('sumi', id, SUNDAY);
    const answer = await change('sumi', 'deactivate');
    expect(answer.status).toBe(409);
    expect(answer.body).toMatchObject({ code: 'HAS_PLANNED_CALLS', plannedCalls: 1 });
    expect((await api().as('sumi').get('/me')).status).toBe(200);
  });

  test('signs out a deactivated salesperson at once', async () => {
    const token = await api().tokenOf('jamil');
    expect((await change('jamil', 'deactivate')).status).toBe(204);
    expect((await api().withToken(token).get('/me')).status).toBe(401);
    expect((await api().signIn('jamil')).body).toMatchObject({ code: 'WRONG_SIGN_IN' });
    expect((await change('jamil', 'activate')).status).toBe(204);
    expect((await api().signIn('jamil')).status).toBe(200);
    expect((await api().withToken(token).get('/me')).status).toBe(401);
  });

  test('changes only the accounts of salespeople', async () => {
    for (const id of [api().ids.rahim, 'nonsense']) {
      for (const to of ['activate', 'deactivate']) {
        const answer = await api().as('rahim').post(`/salespeople/${id}/${to}`);
        expect(answer.status).toBe(404);
      }
    }
  });
});
