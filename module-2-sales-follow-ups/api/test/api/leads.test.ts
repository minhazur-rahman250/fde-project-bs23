import { expect, test } from '@jest/globals';
import type { LeadView } from '../../src/leads/lead.view.js';
import { SCHOOL, wrongFields } from './test-api.js';
import { useApi } from './use-api.js';

const api = useApi();
const names = async (who: 'jamil' | 'rahim', text: string) =>
  (await api().leads(who, `?q=${encodeURIComponent(text)}`)).items.map(({ name }) => name);

test("saves a salesperson's lead as their own", async () => {
  const body = { ...SCHOOL, phone: '01711-000000' };
  const answer = await api().as('sumi').post<LeadView>('/leads', body);
  expect(answer.status).toBe(201);
  expect(answer.body).toMatchObject({
    ...SCHOOL,
    salesperson: { id: api().ids.sumi, name: 'Sumi' },
    version: 1,
    nextCallAt: null,
  });
});

test('lets the manager save a lead for a salesperson', async () => {
  const rahim = api().as('rahim');
  const saved = await rahim.post<LeadView>('/leads', {
    ...SCHOOL,
    salespersonId: api().ids.jamil,
  });
  expect(saved.body.salesperson.name).toBe('Jamil');
  for (const salespersonId of [undefined, 'nonsense', api().ids.rahim]) {
    const answer = await rahim.post('/leads', { ...SCHOOL, salespersonId });
    expect(answer.status).toBe(422);
    expect(wrongFields(answer)).toEqual({ salespersonId: 'CHOOSE_SALESPERSON' });
  }
});

test('refuses a salesperson saving for someone else', async () => {
  const answer = await api()
    .as('jamil')
    .post('/leads', { ...SCHOOL, salespersonId: api().ids.sumi });
  expect(answer.status).toBe(422);
  expect(wrongFields(answer)).toEqual({ salespersonId: 'NOT_YOURS' });
  expect((await api().leads('rahim')).total).toBe(0);
});

test('names every wrong field of a lead', async () => {
  const body = { name: ' ', phone: '123', note: 'x'.repeat(1001) };
  const answer = await api().as('sumi').post('/leads', body);
  expect(answer.status).toBe(422);
  expect(wrongFields(answer)).toEqual({
    name: 'REQUIRED',
    phone: 'NOT_A_PHONE',
    note: 'TOO_LONG',
  });
  const odd = await api().as('sumi').post('/leads', { name: 5, phone: [], note: 'a\0b' });
  expect(wrongFields(odd)).toEqual({ name: 'NOT_VALID', phone: 'NOT_A_PHONE', note: 'NOT_VALID' });
  await api().lead('sumi', { name: 'ক'.repeat(100), note: 'x'.repeat(1000) });
});

test('refuses a lead for an inactive salesperson', async () => {
  await api().as('rahim').post(`/salespeople/${api().ids.jamil}/deactivate`);
  const answer = await api()
    .as('rahim')
    .post('/leads', { ...SCHOOL, salespersonId: api().ids.jamil });
  expect(wrongFields(answer)).toEqual({ salespersonId: 'CHOOSE_SALESPERSON' });
});

test('keeps a Bangla name exactly', async () => {
  const { id } = await api().lead('sumi', { name: 'আদর্শ স্কুল' });
  const { body } = await api().as('sumi').get<LeadView>(`/leads/${id}`);
  expect(body.name).toBe('আদর্শ স্কুল');
});

test('saves an edit of a lead', async () => {
  const { id } = await api().lead('sumi');
  const changes = { version: 1, phone: '02 9988776', note: '200 shirts' };
  const answer = await api().as('sumi').patch<LeadView>(`/leads/${id}`, changes);
  expect(answer.status).toBe(200);
  expect(answer.body).toMatchObject({
    name: 'The school',
    phone: '029988776',
    note: '200 shirts',
    version: 2,
  });
  const [, edited] = await api().history(id);
  expect(edited).toMatchObject({
    kind: 'LEAD_EDITED',
    actor: { name: 'Sumi' },
    changes: [
      { field: 'phone', from: '01711000000', to: '029988776' },
      { field: 'note', from: '150 shirts', to: '200 shirts' },
    ],
  });
});

test('saves nothing for an edit without a change', async () => {
  const { id } = await api().lead('sumi');
  const same = { version: 1, phone: '+880 1711-000000' };
  const answer = await api().as('sumi').patch<LeadView>(`/leads/${id}`, same);
  expect(answer.body.version).toBe(1);
  expect(await api().history(id)).toHaveLength(1);
});

test('refuses an edit of a lead that has changed', async () => {
  const { id } = await api().lead('sumi');
  const edit = (note: string) => api().as('sumi').patch(`/leads/${id}`, { version: 1, note });
  expect((await edit('200 shirts')).status).toBe(200);
  const late = await edit('300 shirts');
  expect(late.status).toBe(409);
  expect(late.body).toMatchObject({ code: 'LEAD_CHANGED' });
  expect((await api().leads('sumi')).items[0]).toMatchObject({ note: '200 shirts' });
});

test('finds a lead by part of its name', async () => {
  await api().lead('jamil', { name: 'Green Club' });
  await api().lead('jamil', { name: 'আদর্শ স্কুল' });
  expect(await names('jamil', 'green')).toEqual(['Green Club']);
  expect(await names('jamil', 'স্কুল')).toEqual(['আদর্শ স্কুল']);
  for (const text of ['%', '_', '\\', '\0', 'blue']) {
    expect(await names('jamil', text)).toEqual([]);
  }
});

test('finds a lead by any form of its phone', async () => {
  await api().lead('jamil');
  await api().lead('jamil', { name: 'Office', phone: '029988776' });
  for (const text of ['01711', '+880 1711', '০১৭১১', '1711-000', '8801711']) {
    expect(await names('jamil', text)).toEqual(['The school']);
  }
  expect(await names('jamil', '02 998')).toEqual(['Office']);
});

test('pages the leads, newest first', async () => {
  for (let count = 1; count <= 25; count++) await api().lead('jamil', { name: `Lead ${count}` });
  const first = await api().leads('jamil');
  const second = await api().leads('jamil', '?page=2');
  expect(first).toMatchObject({ total: 25, page: 1, pageSize: 20 });
  expect(first.items).toHaveLength(20);
  expect(second.items).toHaveLength(5);
  const all = [...first.items, ...second.items];
  expect(new Set(all.map(({ id }) => id)).size).toBe(25);
  for (const query of ['?page=0', '?pageSize=101', '?page=x']) {
    expect((await api().as('jamil').get(`/leads${query}`)).status).toBe(422);
  }
});

test('puts the newest lead first', async () => {
  await api().lead('jamil', { name: 'Older' });
  api().clock.set('2026-12-10 10:01');
  await api().lead('jamil', { name: 'Newer' });
  expect((await api().leads('jamil')).items.map(({ name }) => name)).toEqual(['Newer', 'Older']);
});

test('lets the manager filter leads by salesperson', async () => {
  await api().lead('sumi');
  await api().lead('jamil', { name: 'Green Club' });
  const { items, total } = await api().leads('rahim', `?salespersonId=${api().ids.jamil}`);
  expect(items.map(({ name }) => name)).toEqual(['Green Club']);
  expect(total).toBe(1);
  expect((await api().leads('rahim')).total).toBe(2);
  expect((await api().as('rahim').get('/leads?salespersonId=x')).status).toBe(422);
});

test('shows the next planned call of a lead', async () => {
  const { id } = await api().lead('sumi');
  await api().planned('sumi', id, '2026-12-14 11:00');
  await api().planned('sumi', id, '2026-12-13 11:00');
  expect((await api().leads('sumi')).items[0]!.nextCallAt).toBe('2026-12-13T05:00:00.000Z');
});
