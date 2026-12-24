import { expect, test } from '@jest/globals';
import type { ProductHistoryView, ProductPageView } from '../../src/products/product.view.js';
import { statuses, wrongFields } from './test-api.js';
import { useApi } from './use-api.js';

const api = useApi();
const change = (body: object, id = api().products.sofa) =>
  api().as('farida').patch(`/products/${id}`, body);
const list = async (query = '') =>
  (await api().as('rafiq').get<ProductPageView>(`/products${query}`)).body;
const names = async (query = '') => (await list(query)).items.map(({ name }) => name);

test('adds a product to the price list', async () => {
  const id = await api().product('Armchair', 22_000);
  const { items, total } = await list();
  expect(total).toBe(5);
  expect(items[0]).toEqual({ id, name: 'Armchair', price: 22_000, listed: true, version: 1 });
});

test('changes a price and keeps the earlier one in the history', async () => {
  api().clock.set('2026-12-05 09:00');
  expect((await change({ price: 65_000, version: 1 })).status).toBe(200);
  expect((await list('?q=sofa')).items.map(({ price }) => price)).toEqual([45_000, 65_000]);
  const path = `/products/${api().products.sofa}/history`;
  const { body } = await api().as('farida').get<ProductHistoryView>(path);
  expect(body.total).toBe(2);
  expect(body.items).toMatchObject([
    { price: 65_000, actor: { name: 'Farida' }, happenedAt: '2026-12-05T03:00:00.000Z' },
    { price: 60_000, actor: { name: 'Farida' }, happenedAt: '2026-12-01T04:00:00.000Z' },
  ]);
  expect(api().logs.join('')).toContain('PRICE_CHANGED');
});

test('names every wrong field of a product', async () => {
  const add = async (body: object) => wrongFields(await api().as('farida').post('/products', body));
  expect(await add({ name: '', price: 0 })).toEqual({ name: 'REQUIRED', price: 'NOT_AN_AMOUNT' });
  expect(await add({ name: 'Armchair', price: 10.5 })).toEqual({ price: 'NOT_AN_AMOUNT' });
  expect(await add({ name: 'Armchair', price: 1_00_00_001 })).toEqual({ price: 'NOT_AN_AMOUNT' });
  expect(await add({ price: 5 })).toEqual({ name: 'REQUIRED' });
  expect(wrongFields(await change({ version: 1, price: null, listed: 'no' }))).toEqual({
    price: 'REQUIRED',
    listed: 'NOT_VALID',
  });
  expect((await list()).total).toBe(4);
});

test('refuses a product name that is used', async () => {
  const answers = [
    await api().as('farida').post('/products', { name: 'sofa', price: 5 }),
    await change({ name: 'SOFA', version: 1 }, api().products.cushion),
  ];
  expect(statuses(answers)).toEqual([409, 409]);
  expect(answers[0]!.body).toMatchObject({ code: 'NAME_USED' });
  expect(await names('?q=sofa')).toEqual(['Small sofa', 'Sofa']);
  // Its own name in other letters is fine.
  expect((await change({ name: 'SOFA', version: 1 })).status).toBe(200);
});

test('refuses a price change when the product has changed', async () => {
  expect((await change({ price: 65_000, version: 1 })).status).toBe(200);
  const second = await change({ price: 70_000, version: 1 });
  expect(second.status).toBe(409);
  expect(second.body).toMatchObject({ code: 'PRODUCT_CHANGED' });
  expect((await list('?q=sofa')).items[1]!.price).toBe(65_000);
});

test('saves nothing when nothing about a product is different', async () => {
  const same = { name: 'Sofa', price: 60_000, listed: true, version: 1 };
  expect((await change(same)).body).toMatchObject({ version: 1 });
  const path = `/products/${api().products.sofa}/history`;
  expect((await api().as('farida').get<ProductHistoryView>(path)).body.total).toBe(1);
});

test('keeps a removed product only in existing quotations', async () => {
  const { id } = await api().deal();
  const draft = await api().draft('rafiq', id);
  expect((await change({ listed: false, version: 1 })).status).toBe(200);
  const other = await api().deal();
  const refused = await api().make('rafiq', other.id, [['cushion'], ['sofa']]);
  expect(refused.status).toBe(422);
  expect(refused.body).toMatchObject({
    fields: [{ field: 'lines.1.productId', code: 'NOT_ON_LIST' }],
  });
  const changed = await api().change('rafiq', draft, [['sofa'], ['cushion']]);
  expect(changed.status).toBe(200);
  const kept = (await api().open(id)).quotations[0]!;
  expect(kept.lines).toMatchObject([{ name: 'Sofa', price: 60_000 }, { name: 'Cushion' }]);
  expect((await api().did('rafiq', kept, 'send')).status).toBe('SENT');
  expect(await names('?onlyListed=true&q=sofa')).toEqual(['Small sofa']);
  expect(await names()).toEqual(['Cushion', 'Dining set', 'Small sofa', 'Sofa']);
  // It can be put back.
  expect((await change({ listed: true, version: 2 })).status).toBe(200);
  expect((await api().make('rafiq', other.id, [['sofa']])).status).toBe(201);
});

test('hides products that do not exist', async () => {
  const farida = api().as('farida');
  const answers = [
    await change({}, api().ids.rafiq),
    await change({}, 'nonsense'),
    await farida.get(`/products/${api().ids.rafiq}/history`),
  ];
  expect(statuses(answers)).toEqual([404, 404, 404]);
});
