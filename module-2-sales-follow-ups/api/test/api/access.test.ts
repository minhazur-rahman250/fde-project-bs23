import { expect, test } from '@jest/globals';
import { statuses } from './test-api.js';
import { useApi } from './use-api.js';

const api = useApi();
const NOBODY = '00000000-0000-4000-8000-000000000000';

test('hides a lead from another salesperson', async () => {
  const { id } = await api().lead('sumi');
  const jamil = api().as('jamil');
  for (const part of ['', '/calls', '/history']) {
    const hidden = await jamil.get(`/leads/${id}${part}`);
    const missing = await jamil.get(`/leads/${NOBODY}${part}`);
    expect(hidden.status).toBe(404);
    expect(hidden.body).toEqual(missing.body);
  }
  expect((await jamil.get('/leads/nonsense')).status).toBe(404);
  // The lead stays hidden whatever is sent.
  expect((await jamil.patch(`/leads/${id}`, {})).status).toBe(404);
  expect((await jamil.post(`/leads/${id}/calls`, {})).status).toBe(404);
  expect((await api().as('rahim').get(`/leads/${id}`)).status).toBe(200);
});

test("leaves other salespeople's work out of every list", async () => {
  const { id } = await api().lead('sumi');
  await api().planned('sumi', id, '2026-12-10 11:00');
  const done = await api().planned('sumi', id, '2026-12-10 12:00');
  await api().done('sumi', done.id);
  const nothing = { OVERDUE: 0, TODAY: 0, UPCOMING: 0, DONE_THIS_WEEK: 0 };
  const asSumi = `&salespersonId=${api().ids.sumi}`;
  for (const list of ['TODAY', 'DONE_THIS_WEEK'] as const) {
    expect(await api().list('jamil', list, asSumi)).toMatchObject({ items: [], counts: nothing });
    expect((await api().list('sumi', list)).items).toHaveLength(1);
    expect((await api().list('rahim', list)).items).toHaveLength(1);
  }
  for (const query of ['', '?q=school', '?q=01711', `?salespersonId=${api().ids.sumi}`]) {
    expect(await api().leads('jamil', query)).toMatchObject({ items: [], total: 0 });
  }
});

test("refuses to change another salesperson's call", async () => {
  const { id } = await api().lead('sumi');
  const call = await api().planned('sumi', id, '2026-12-13 11:00');
  const answers = [
    await api().moveTo('jamil', call.id, '2026-12-14 11:00'),
    await api().done('jamil', call.id),
    await api().cancel('jamil', call.id),
    await api().done('jamil', NOBODY),
    await api().done('jamil', 'nonsense'),
  ];
  expect(statuses(answers)).toEqual([404, 404, 404, 404, 404]);
  expect(await api().callsOf(id)).toEqual([call]);
});

test('hides a handed-over lead from the earlier salesperson', async () => {
  const { id } = await api().lead('sumi');
  const call = await api().planned('sumi', id, '2026-12-13 11:00');
  await api().handOver(id, 'jamil');
  expect((await api().as('sumi').get(`/leads/${id}`)).status).toBe(404);
  expect((await api().done('sumi', call.id)).status).toBe(404);
  expect((await api().as('jamil').get(`/leads/${id}`)).status).toBe(200);
});

test("refuses the manager's actions to a salesperson", async () => {
  const { id } = await api().lead('jamil');
  const jamil = api().as('jamil');
  const answers = [
    await jamil.get('/numbers'),
    await jamil.get('/salespeople'),
    await jamil.post('/salespeople', {}),
    await jamil.post(`/salespeople/${api().ids.sumi}/deactivate`),
    await jamil.post(`/salespeople/${api().ids.sumi}/activate`),
    await api().handOver(id, 'sumi', 'jamil'),
  ];
  expect(statuses(answers)).toEqual([403, 403, 403, 403, 403, 403]);
  expect(answers[0]!.body).toMatchObject({ code: 'MANAGER_ONLY' });
  expect(api().logs.filter((line) => line.includes('ACCESS_REFUSED'))).toHaveLength(6);
});

test("refuses the salesperson's actions to the manager", async () => {
  const lead = await api().lead('sumi');
  const call = await api().planned('sumi', lead.id, '2026-12-13 11:00');
  const answers = [
    await api().planAt('rahim', lead.id, '2026-12-14 11:00'),
    await api().moveTo('rahim', call.id, '2026-12-14 11:00'),
    await api().done('rahim', call.id),
    await api().cancel('rahim', call.id),
    await api().as('rahim').patch(`/leads/${lead.id}`, { version: 1, name: 'Other' }),
  ];
  expect(statuses(answers)).toEqual([403, 403, 403, 403, 403]);
  expect(await api().callsOf(lead.id)).toEqual([call]);
  expect((await api().as('rahim').get(`/leads/${lead.id}`)).body).toMatchObject(SAME_NAME);
});
const SAME_NAME = { name: 'The school', version: 1 };
