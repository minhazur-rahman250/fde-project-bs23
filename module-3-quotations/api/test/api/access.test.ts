import { expect, test } from '@jest/globals';
import { statuses } from './test-api.js';
import { useApi } from './use-api.js';

const api = useApi();
const NOBODY = '00000000-0000-4000-8000-000000000000';

test('hides a deal from another salesperson', async () => {
  const { id } = await api().deal('rafiq');
  const mitu = api().as('mitu');
  for (const part of ['', '/history']) {
    const hidden = await mitu.get(`/deals/${id}${part}`);
    const missing = await mitu.get(`/deals/${NOBODY}${part}`);
    expect(hidden.status).toBe(404);
    expect(hidden.body).toEqual(missing.body);
  }
  expect((await mitu.get('/deals/nonsense')).status).toBe(404);
  // The deal stays hidden whatever is sent.
  expect((await mitu.patch(`/deals/${id}`, {})).status).toBe(404);
  expect((await mitu.post(`/deals/${id}/quotations`, {})).status).toBe(404);
  expect((await api().as('farida').get(`/deals/${id}`)).status).toBe(200);
});

test("leaves other salespeople's deals out of every list", async () => {
  await api().won('rafiq');
  await api().deal('rafiq');
  const nothing = { NEW: 0, QUOTED: 0, WON: 0, LOST: 0 };
  for (const query of ['', '?stage=WON', '?q=hasan', '?q=01711', '?wonIn=2026-12']) {
    expect(await api().deals('mitu', query)).toMatchObject({
      items: [],
      total: 0,
      counts: nothing,
    });
    expect((await api().deals('rafiq', query)).total).toBeGreaterThan(0);
    expect((await api().deals('farida', query)).total).toBeGreaterThan(0);
  }
});

test("refuses to touch another salesperson's quotations", async () => {
  const { id } = await api().deal('rafiq');
  const sent = await api().sent('rafiq', id);
  const draft = await api().draft('rafiq', id);
  const before = await api().open(id);
  const answers = [
    await api().change('mitu', draft, [['cushion']]),
    await api().step('mitu', draft, 'send'),
    await api().step('mitu', draft, 'ask'),
    await api().step('mitu', draft, 'take-back'),
    await api().step('mitu', sent, 'accept'),
    await api().step('mitu', sent, 'reject'),
    await api().step('mitu', { id: NOBODY, version: 1 }, 'accept'),
    await api().step('mitu', { id: 'nonsense', version: 1 }, 'accept'),
    await api().make('mitu', id, [['cushion']]),
    await api().lose('mitu', id),
  ];
  expect(statuses(answers)).toEqual(answers.map(() => 404));
  expect(await api().open(id)).toEqual(before);
});

test("refuses the director's actions to a salesperson", async () => {
  const { id } = await api().deal('rafiq');
  const waiting = await api().did('rafiq', await api().draft('rafiq', id, [['dining']]), 'ask');
  const rafiq = api().as('rafiq');
  const sofa = `/products/${api().products.sofa}`;
  api().logs.length = 0;
  const answers = [
    await api().step('rafiq', waiting, 'approve'),
    await api().step('rafiq', waiting, 'send-back', 'No'),
    await rafiq.get('/quotations/waiting'),
    await rafiq.get('/numbers'),
    await rafiq.post('/products', { name: 'Armchair', price: 22_000 }),
    await rafiq.patch(sofa, { price: 1, version: 1 }),
    await rafiq.get(`${sofa}/history`),
  ];
  expect(statuses(answers)).toEqual([403, 403, 403, 403, 403, 403, 403]);
  expect(answers[2]!.body).toMatchObject({ code: 'DIRECTOR_ONLY' });
  expect(api().logs.filter((line) => line.includes('ACCESS_REFUSED'))).toHaveLength(7);
  expect(await api().statusesOf(id)).toEqual(['WAITING']);
  const { body } = await rafiq.get<{ items: { name: string; price: number }[] }>('/products');
  expect(body.items).toHaveLength(4);
  expect(body.items.find(({ name }) => name === 'Sofa')).toMatchObject({ price: 60_000 });
});

test("refuses the salesperson's actions to the director", async () => {
  const { id } = await api().deal('rafiq');
  const sent = await api().sent('rafiq', id);
  const draft = await api().draft('rafiq', id);
  const before = await api().open(id);
  const farida = api().as('farida');
  const answers = [
    await farida.post('/deals', { customer: 'X' }),
    await farida.patch(`/deals/${id}`, { version: 1, note: 'Other' }),
    await api().make('farida', id, [['cushion']]),
    await api().change('farida', draft, [['cushion']]),
    await api().step('farida', draft, 'ask'),
    await api().step('farida', draft, 'take-back'),
    await api().step('farida', draft, 'send'),
    await api().step('farida', sent, 'accept'),
    await api().step('farida', sent, 'reject'),
    await api().lose('farida', id),
  ];
  expect(statuses(answers)).toEqual(answers.map(() => 403));
  expect(answers[0]!.body).toMatchObject({ code: 'SALESPERSON_ONLY' });
  expect(await api().open(id)).toEqual(before);
});
