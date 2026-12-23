import { describe, expect, test } from '@jest/globals';
import type { CallView } from '../../src/calls/call.view.js';
import type { ErrorBody } from '../../src/common/errors.js';
import { statuses, wrongFields } from './test-api.js';
import { useApi } from './use-api.js';

const api = useApi();
const SUNDAY = '2026-12-13 11:00';

describe('planning', () => {
  test('plans a call with a date, a time and a note', async () => {
    const { id } = await api().lead('sumi');
    const answer = await api().planAt('sumi', id, SUNDAY);
    expect(answer.status).toBe(201);
    expect(answer.body).toMatchObject({
      kind: 'CALL',
      dueAt: '2026-12-13T05:00:00.000Z',
      note: 'About sizes',
      state: 'PLANNED',
      list: 'UPCOMING',
      outcome: null,
      lead: { id, name: 'The school', phone: '01711000000' },
      salesperson: { name: 'Sumi' },
    });
  });

  test('plans a meeting', async () => {
    const { id } = await api().lead('sumi');
    const call = await api().planned('sumi', id, SUNDAY, { kind: 'MEETING' });
    expect(call.kind).toBe('MEETING');
  });

  test('names every wrong field of a call', async () => {
    const { id } = await api().lead('sumi');
    const wrong = await api().planAt<ErrorBody>('sumi', id, '2026-02-30 25:00', { note: ' ' });
    expect(wrong.status).toBe(422);
    expect(wrongFields(wrong)).toEqual({
      date: 'NOT_A_DATE',
      time: 'NOT_A_TIME',
      note: 'REQUIRED',
    });
    const empty = await api().as('sumi').post(`/leads/${id}/calls`, { kind: 'VISIT', date: 5 });
    expect(wrongFields(empty)).toEqual({
      kind: 'NOT_VALID',
      date: 'NOT_A_DATE',
      time: 'REQUIRED',
      note: 'REQUIRED',
    });
  });

  test('refuses a call in the past', async () => {
    const { id } = await api().lead('sumi');
    const late = await api().planAt<ErrorBody>('sumi', id, '2026-12-10 09:59');
    expect(late.status).toBe(422);
    expect(wrongFields(late)).toEqual({ date: 'IN_PAST' });
    expect(await api().callsOf(id)).toEqual([]);
    expect((await api().planAt('sumi', id, '2026-12-10 10:00')).status).toBe(201);
  });

  test('refuses a call more than a year ahead', async () => {
    const { id } = await api().lead('sumi');
    const far = await api().planAt<ErrorBody>('sumi', id, '2027-12-11 00:00');
    expect(wrongFields(far)).toEqual({ date: 'TOO_FAR' });
    expect((await api().planAt('sumi', id, '2027-12-10 23:59')).status).toBe(201);
  });

  test('refuses a second call at the same time', async () => {
    const school = await api().lead('sumi');
    const club = await api().lead('sumi', { name: 'Green Club' });
    await api().planned('sumi', school.id, SUNDAY);
    const second = await api().planAt<ErrorBody>('sumi', club.id, SUNDAY);
    expect(second.status).toBe(409);
    expect(second.body).toMatchObject({
      code: 'TIME_TAKEN',
      clashes: [{ dueAt: '2026-12-13T05:00:00.000Z', lead: { id: school.id, name: 'The school' } }],
    });
    expect(await api().callsOf(club.id)).toEqual([]);
  });

  test('accepts another minute and another salesperson', async () => {
    const { id } = await api().lead('sumi');
    const other = await api().lead('jamil');
    const answers = [
      await api().planAt('sumi', id, SUNDAY),
      await api().planAt('sumi', id, '2026-12-13 11:01'),
      await api().planAt('jamil', other.id, SUNDAY),
    ];
    expect(statuses(answers)).toEqual([201, 201, 201]);
  });

  test('frees the time of a cancelled call', async () => {
    const { id } = await api().lead('sumi');
    const call = await api().planned('sumi', id, SUNDAY);
    await api().cancel('sumi', call.id);
    expect((await api().planAt('sumi', id, SUNDAY)).status).toBe(201);
  });
});

describe('finishing', () => {
  test('marks a call Done with what happened', async () => {
    const { id } = await api().lead('sumi');
    const call = await api().planned('sumi', id, SUNDAY);
    const { status, body } = await api().done('sumi', call.id);
    expect(status).toBe(200);
    expect(body).toMatchObject({
      state: 'DONE',
      list: null,
      outcome: 'They want 100 M and 50 L',
      finishedAt: '2026-12-10T04:00:00.000Z',
      salesperson: { name: 'Sumi' },
    });
  });

  test('refuses to finish a call without words', async () => {
    const { id } = await api().lead('sumi');
    const call = await api().planned('sumi', id, SUNDAY);
    const done = await api().done<ErrorBody>('sumi', call.id, '');
    const cancelled = await api().cancel<ErrorBody>('sumi', call.id, '   ');
    expect(wrongFields(done)).toEqual({ whatHappened: 'REQUIRED' });
    expect(wrongFields(cancelled)).toEqual({ reason: 'REQUIRED' });
    expect(await api().callsOf(id)).toEqual([call]);
  });

  test('cancels a call with a reason', async () => {
    const { id } = await api().lead('sumi');
    const call = await api().planned('sumi', id, SUNDAY);
    const { body } = await api().cancel('sumi', call.id);
    expect(body).toMatchObject({ state: 'CANCELLED', outcome: 'School closed' });
  });

  test('refuses every change to a finished call', async () => {
    const { id } = await api().lead('sumi');
    const done = await api().planned('sumi', id, SUNDAY);
    const cancelled = await api().planned('sumi', id, '2026-12-14 11:00');
    await api().done('sumi', done.id);
    await api().cancel('sumi', cancelled.id);
    const before = await api().callsOf(id);
    for (const call of [done, cancelled]) {
      const answers = [
        await api().moveTo<ErrorBody>('sumi', call.id, '2026-12-15 15:00'),
        await api().done<ErrorBody>('sumi', call.id),
        await api().cancel<ErrorBody>('sumi', call.id),
      ];
      expect(statuses(answers)).toEqual([409, 409, 409]);
      expect(answers[0]!.body.code).toBe('CALL_FINISHED');
    }
    expect(await api().callsOf(id)).toEqual(before);
  });
});

describe('moving', () => {
  test('moves a call and keeps the old date', async () => {
    const { id } = await api().lead('sumi');
    const call = await api().planned('sumi', id, SUNDAY);
    const { status, body } = await api().moveTo('sumi', call.id, '2026-12-15 15:00');
    expect(status).toBe(200);
    expect(body).toMatchObject({ dueAt: '2026-12-15T09:00:00.000Z', state: 'PLANNED' });
    expect((await api().history(id)).at(-1)).toMatchObject({
      kind: 'CALL_MOVED',
      callKind: 'CALL',
      oldDueAt: '2026-12-13T05:00:00.000Z',
      dueAt: '2026-12-15T09:00:00.000Z',
      words: 'The school asked',
    });
  });

  test('refuses a move without a reason or a change', async () => {
    const { id } = await api().lead('sumi');
    const call = await api().planned('sumi', id, SUNDAY);
    const noReason = await api().moveTo<ErrorBody>('sumi', call.id, '2026-12-15 15:00', '');
    expect(wrongFields(noReason)).toEqual({ reason: 'REQUIRED' });
    const same = await api().moveTo<ErrorBody>('sumi', call.id, SUNDAY);
    expect(same.status).toBe(422);
    expect(wrongFields(same)).toEqual({ time: 'SAME_TIME' });
    expect(await api().history(id)).toHaveLength(2);
  });

  test('refuses a move into the past or onto another call', async () => {
    const { id } = await api().lead('sumi');
    const call = await api().planned('sumi', id, SUNDAY);
    await api().planned('sumi', id, '2026-12-14 11:00');
    const past = await api().moveTo<ErrorBody>('sumi', call.id, '2026-12-09 11:00');
    const taken = await api().moveTo<ErrorBody>('sumi', call.id, '2026-12-14 11:00');
    expect(statuses([past, taken])).toEqual([422, 409]);
    expect(taken.body.code).toBe('TIME_TAKEN');
    expect((await api().callsOf(id))[0]).toEqual(call);
  });

  test('moves an overdue call to a new date', async () => {
    const { id } = await api().lead('sumi');
    const call = await api().planned('sumi', id, SUNDAY);
    api().clock.set('2026-12-14 09:00');
    const { body } = await api().moveTo('sumi', call.id, '2026-12-15 11:00');
    expect(body.list).toBe('UPCOMING');
  });
});

describe('lists', () => {
  test('shows the Sunday call under Overdue on Monday', async () => {
    const { id } = await api().lead('sumi');
    const call = await api().planned('sumi', id, SUNDAY);
    api().clock.set('2026-12-14 00:00');
    const { items, counts } = await api().list('sumi', 'OVERDUE');
    expect(items).toEqual([{ ...call, list: 'OVERDUE' }]);
    expect(counts).toEqual({ OVERDUE: 1, TODAY: 0, UPCOMING: 0, DONE_THIS_WEEK: 0 });
  });

  test('lists only planned calls, earliest first', async () => {
    const { id } = await api().lead('sumi');
    const times = [
      '2026-12-11 11:00',
      '2026-12-10 12:00',
      '2026-12-12 23:59',
      '2026-12-12 09:00',
      '2026-12-13 00:00',
      '2026-12-14 08:00',
    ];
    for (const time of times) await api().planned('sumi', id, time);
    const done = await api().planned('sumi', id, '2026-12-12 10:00');
    const cancelled = await api().planned('sumi', id, '2026-12-14 10:00');
    await api().done('sumi', done.id);
    await api().cancel('sumi', cancelled.id);
    api().clock.set('2026-12-12 23:30');
    const due = async (list: 'OVERDUE' | 'TODAY' | 'UPCOMING') => {
      const { items, counts, total } = await api().list('sumi', list);
      expect(total).toBe(items.length);
      expect(counts).toEqual({ OVERDUE: 2, TODAY: 2, UPCOMING: 2, DONE_THIS_WEEK: 1 });
      expect(new Set(items.map((item) => item.list))).toEqual(new Set([list]));
      return items.map(({ dueAt }) => dueAt);
    };
    expect(await due('OVERDUE')).toEqual(['2026-12-10T06:00:00.000Z', '2026-12-11T05:00:00.000Z']);
    expect(await due('TODAY')).toEqual(['2026-12-12T03:00:00.000Z', '2026-12-12T17:59:00.000Z']);
    expect(await due('UPCOMING')).toEqual(['2026-12-12T18:00:00.000Z', '2026-12-14T02:00:00.000Z']);
  });

  test('lists the calls done this week, latest first', async () => {
    const { id } = await api().lead('sumi');
    const finish = async (when: string, now: string): Promise<CallView> => {
      const call = await api().planned('sumi', id, when);
      api().clock.set(now);
      return (await api().done('sumi', call.id)).body;
    };
    await finish('2026-12-11 11:00', '2026-12-12 23:59');
    const first = await finish('2026-12-13 11:00', '2026-12-13 00:00');
    const second = await finish('2026-12-14 11:00', '2026-12-13 09:00');
    expect((await api().list('sumi', 'DONE_THIS_WEEK')).items).toEqual([second, first]);
  });

  test('refuses a list that does not exist', async () => {
    const answer = await api().as('sumi').get('/calls?list=LATER');
    expect(wrongFields(answer)).toEqual({ list: 'NOT_VALID' });
  });
});
