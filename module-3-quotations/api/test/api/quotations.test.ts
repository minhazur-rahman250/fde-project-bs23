import { describe, expect, test } from '@jest/globals';
import { statuses, wrongFields, type Wanted } from './test-api.js';
import { useApi } from './use-api.js';

const api = useApi();
const NOBODY = '00000000-0000-4000-8000-000000000000';

/** The director changes a product of the price list. */
const setProduct = (key: 'sofa' | 'cushion', body: object, version = 1) =>
  api()
    .as('farida')
    .patch(`/products/${api().products[key]}`, { ...body, version });

describe('making', () => {
  test('makes a quotation with the total of its lines', async () => {
    const { id } = await api().deal();
    const { status, body } = await api().make('rafiq', id, [['sofa'], ['cushion', 2]]);
    expect(status).toBe(201);
    expect(body).toMatchObject({ leftOut: [], earlierPrices: [], deal: { stage: 'NEW' } });
    expect(body.deal.quotations).toMatchObject([
      {
        number: 1,
        status: 'DRAFT',
        total: 63_000,
        needsApproval: false,
        sentAt: null,
        validUntil: null,
        lines: [
          { name: 'Sofa', price: 60_000, quantity: 1 },
          { name: 'Cushion', price: 1_500, quantity: 2 },
        ],
      },
    ]);
  });

  const problems = async (dealId: string, wanted: Wanted) => {
    const answer = await api().make('rafiq', dealId, wanted);
    expect(answer.status).toBe(422);
    return wrongFields(answer as never);
  };

  test('refuses a quantity below 1 or not whole', async () => {
    const { id } = await api().deal();
    for (const quantity of [0, 1.5, -1, null, '2', 10_000]) {
      expect(await problems(id, [['sofa'], ['cushion', quantity]])).toEqual({
        'lines.1.quantity': 'NOT_A_QUANTITY',
      });
    }
    expect((await api().open(id)).quotations).toEqual([]);
  });

  test('refuses an empty, unknown or repeated product', async () => {
    const { id } = await api().deal();
    expect(await problems(id, [])).toEqual({ lines: 'REQUIRED' });
    const unknown = { 'lines.1.productId': 'NOT_ON_LIST' };
    expect(await problems(id, [['sofa'], [NOBODY]])).toEqual(unknown);
    expect(await problems(id, [['sofa'], ['nonsense']])).toEqual(unknown);
    expect(await problems(id, [['sofa'], ['sofa', 2]])).toEqual({
      'lines.1.productId': 'REPEATED',
    });
    const many = Array.from({ length: 51 }, (): Wanted[number] => ['sofa']);
    expect(await problems(id, many)).toEqual({ lines: 'TOO_MANY' });
    expect((await api().open(id)).quotations).toEqual([]);
  });

  test('takes either lines or an earlier version', async () => {
    const { id } = await api().deal();
    const other = await api().lost();
    const lines = api().lines([['sofa']]);
    const tries: [object, object][] = [
      [{}, { lines: 'REQUIRED' }],
      [{ lines: 'sofa' }, { lines: 'NOT_VALID' }],
      [
        { lines: [null] },
        { 'lines.0.productId': 'NOT_ON_LIST', 'lines.0.quantity': 'NOT_A_QUANTITY' },
      ],
      [{ lines, fromQuotationId: NOBODY }, { fromQuotationId: 'NOT_VALID' }],
      [{ fromQuotationId: NOBODY }, { fromQuotationId: 'NOT_VALID' }],
      [{ fromQuotationId: other.id }, { fromQuotationId: 'NOT_VALID' }],
    ];
    for (const [body, problem] of tries) {
      const answer = await api().as('rafiq').post(`/deals/${id}/quotations`, body);
      expect(answer.status).toBe(422);
      expect(wrongFields(answer)).toEqual(problem);
    }
  });

  test('allows one open draft for each deal', async () => {
    const [one, two] = [await api().deal(), await api().deal()];
    await api().draft('rafiq', one.id);
    await api().did('rafiq', await api().draft('rafiq', two.id, [['dining']]), 'ask');
    const answers = [
      await api().make('rafiq', one.id, [['cushion']]),
      await api().make('rafiq', two.id, [['cushion']]),
    ];
    expect(statuses(answers)).toEqual([409, 409]);
    expect(answers[0]!.body).toMatchObject({ code: 'DRAFT_EXISTS' });
    expect(await api().statusesOf(two.id)).toEqual(['WAITING']);
  });

  test('refuses a quotation for a closed deal', async () => {
    for (const { id, quotations } of [await api().won(), await api().lost()]) {
      const { status, body } = await api().make('rafiq', id, [['cushion']]);
      expect(status).toBe(409);
      expect(body).toMatchObject({ code: 'DEAL_CLOSED' });
      expect((await api().open(id)).quotations).toEqual(quotations);
    }
  });
});

describe('prices', () => {
  test('keeps the prices a quotation was made with', async () => {
    const { id } = await api().deal();
    await api().sent('rafiq', id);
    await setProduct('sofa', { price: 65_000, name: 'Large sofa' });
    expect((await api().open(id)).quotations[0]).toMatchObject({
      total: 60_000,
      lines: [{ name: 'Sofa', price: 60_000 }],
    });
  });

  test("keeps the price of a draft's products when it is changed", async () => {
    const { id } = await api().deal();
    const draft = await api().draft('rafiq', id);
    await setProduct('sofa', { price: 65_000 });
    await setProduct('cushion', { price: 2_000 });
    const { body } = await api().change('rafiq', draft, [
      ['sofa', 2],
      ['cushion', 1],
    ]);
    expect(body.quotations).toMatchObject([
      { total: 1_22_000, version: 2, lines: [{ price: 60_000 }, { price: 2_000 }] },
    ]);
    const changed = (await api().history(id)).at(-1);
    expect(changed).toMatchObject({ kind: 'QUOTATION_CHANGED', amount: 1_22_000 });
    expect(changed!.changes).toEqual([
      { field: 'Sofa', from: '1', to: '2' },
      { field: 'Cushion', from: '0', to: '1' },
    ]);
  });

  test('saves nothing when no line is different', async () => {
    const { id } = await api().deal();
    const draft = await api().draft('rafiq', id);
    const { body } = await api().change('rafiq', draft, [['sofa']]);
    expect(body.quotations[0]).toEqual(draft);
    expect(await api().history(id)).toHaveLength(2);
  });
});

describe('sending', () => {
  test('sends a quotation and makes the deal Quoted', async () => {
    const { id } = await api().deal();
    const draft = await api().draft('rafiq', id, [['sofa'], ['cushion', 2]]);
    const { status, body } = await api().step('rafiq', draft, 'send');
    expect(status).toBe(200);
    expect(body.stage).toBe('QUOTED');
    expect(body.quotations[0]).toMatchObject({
      status: 'SENT',
      sentAt: '2026-12-01T04:00:00.000Z',
      // The end of 16 Dec in Dhaka.
      validUntil: '2026-12-16T17:59:59.999Z',
    });
  });

  test('refuses to change a quotation after it was sent', async () => {
    const [sent, rejected, expired, cancelled] = [
      await api().deal(),
      await api().deal(),
      await api().deal(),
      await api().deal(),
    ];
    await api().sent('rafiq', expired.id);
    api().clock.set('2026-12-20 10:00');
    await api().sent('rafiq', sent.id);
    await api().did('rafiq', await api().sent('rafiq', rejected.id), 'reject');
    await api().sent('rafiq', cancelled.id);
    await api().lose('rafiq', cancelled.id);
    const deals = [sent, rejected, expired, cancelled, await api().won()];
    const found = [];
    for (const { id } of deals) {
      const before = await api().open(id);
      const quotation = before.quotations[0]!;
      const answer = await api().change('rafiq', quotation, [['cushion', 9]]);
      expect(answer.status).toBe(409);
      expect(await api().open(id)).toEqual(before);
      found.push(quotation.status);
    }
    expect(found).toEqual(['SENT', 'REJECTED', 'EXPIRED', 'CANCELLED', 'ACCEPTED']);
  });

  test('refuses to send a quotation twice', async () => {
    const { id } = await api().deal();
    const sent = await api().sent('rafiq', id);
    api().clock.set('2026-12-05 10:00');
    const again = await api().step('rafiq', sent, 'send');
    expect(again.status).toBe(409);
    expect(again.body).toMatchObject({ code: 'NOT_A_DRAFT' });
    expect((await api().open(id)).quotations[0]).toEqual(sent);
  });

  test('refuses to send a draft that has changed', async () => {
    const { id } = await api().deal();
    const seen = await api().draft('rafiq', id);
    expect((await api().change('rafiq', seen, [['small']])).status).toBe(200);
    const answers = [
      await api().step('rafiq', seen, 'send'),
      await api().change('rafiq', seen, [['cushion']]),
    ];
    expect(statuses(answers)).toEqual([409, 409]);
    expect(answers[0]!.body).toMatchObject({ code: 'QUOTATION_CHANGED' });
    expect((await api().open(id)).quotations).toMatchObject([{ status: 'DRAFT', total: 45_000 }]);
  });
});

describe('new versions', () => {
  test("makes a new version at today's prices", async () => {
    const { id } = await api().deal();
    const first = await api().sent('rafiq', id, [['sofa'], ['cushion', 2]]);
    await setProduct('sofa', { price: 65_000 });
    const { status, body } = await api().remake('rafiq', id, first.id);
    expect(status).toBe(201);
    expect(body.deal.quotations[0]).toMatchObject({
      number: 2,
      status: 'DRAFT',
      total: 68_000,
      lines: [
        { name: 'Sofa', price: 65_000, quantity: 1 },
        { name: 'Cushion', price: 1_500, quantity: 2 },
      ],
    });
    expect(body.earlierPrices).toEqual([
      { productId: api().products.sofa, price: 60_000 },
      { productId: api().products.cushion, price: 1_500 },
    ]);
    expect(body.leftOut).toEqual([]);
  });

  test('rejects the earlier version when a new one is sent', async () => {
    const { id } = await api().deal();
    const first = await api().sent('rafiq', id);
    const second = (await api().remake('rafiq', id, first.id)).body.deal.quotations[0]!;
    expect(await api().statusesOf(id)).toEqual(['SENT', 'DRAFT']);
    await api().did('rafiq', second, 'send');
    expect(await api().statusesOf(id)).toEqual(['REJECTED', 'SENT']);
    const told = (await api().history(id)).slice(-2);
    expect(told).toMatchObject([
      { kind: 'SENT', quotation: { number: 2 } },
      { kind: 'REPLACED', quotation: { number: 1 } },
    ]);
  });

  test('leaves removed products out of a new version', async () => {
    const { id } = await api().deal();
    const first = await api().sent('rafiq', id, [['sofa'], ['cushion', 2]]);
    await setProduct('sofa', { listed: false });
    const { status, body } = await api().remake('rafiq', id, first.id);
    expect(status).toBe(201);
    expect(body.leftOut).toEqual(['Sofa']);
    expect(body.deal.quotations[0]).toMatchObject({ total: 3_000, lines: [{ name: 'Cushion' }] });
  });

  test('refuses a new version when nothing is left of it', async () => {
    const { id } = await api().deal();
    const first = await api().sent('rafiq', id);
    await setProduct('sofa', { listed: false });
    const { status, body } = await api().remake('rafiq', id, first.id);
    expect(status).toBe(409);
    expect(body).toMatchObject({ code: 'NOTHING_LEFT' });
    expect(await api().statusesOf(id)).toEqual(['SENT']);
  });
});

describe('fifteen days', () => {
  test('accepts a quotation until the end of the last day', async () => {
    const { id } = await api().deal();
    const sent = await api().sent('rafiq', id);
    api().clock.set('2026-12-16 23:59:59');
    expect((await api().step('rafiq', sent, 'accept')).status).toBe(200);
    expect((await api().open(id)).stage).toBe('WON');
  });

  test('refuses to accept an expired quotation', async () => {
    const { id } = await api().deal();
    const sent = await api().sent('rafiq', id);
    api().clock.set('2026-12-17 00:00');
    const { status, body } = await api().step('rafiq', sent, 'accept');
    expect(status).toBe(409);
    expect(body).toMatchObject({ code: 'QUOTATION_EXPIRED' });
    expect((await api().open(id)).stage).toBe('QUOTED');
  });

  test('shows a quotation as Expired after its last day', async () => {
    const { id } = await api().deal();
    await api().sent('rafiq', id);
    api().clock.set('2026-12-17 00:00');
    expect((await api().open(id)).quotations[0]).toMatchObject({
      status: 'EXPIRED',
      closedAt: '2026-12-16T17:59:59.999Z',
    });
    expect((await api().deals('rafiq')).items[0]!.latest).toMatchObject({ status: 'EXPIRED' });
    expect((await api().history(id)).at(-1)).toMatchObject({ kind: 'EXPIRED' });
  });

  test('keeps an expired version Expired', async () => {
    const { id } = await api().deal();
    const first = await api().sent('rafiq', id);
    api().clock.set('2026-12-20 10:00');
    const second = (await api().remake('rafiq', id, first.id)).body.deal.quotations[0]!;
    await api().did('rafiq', second, 'send');
    expect(await api().statusesOf(id)).toEqual(['EXPIRED', 'SENT']);
    const kinds = (await api().history(id)).map(({ kind }) => kind);
    expect(kinds.filter((kind) => kind === 'EXPIRED')).toHaveLength(1);
    expect(kinds).not.toContain('REPLACED');
  });
});

describe("the customer's answer", () => {
  test('records that the customer rejected a quotation', async () => {
    const { id } = await api().deal();
    const { status, body } = await api().step('rafiq', await api().sent('rafiq', id), 'reject');
    expect(status).toBe(200);
    expect(body).toMatchObject({ stage: 'QUOTED', quotations: [{ status: 'REJECTED' }] });
  });

  test('takes an answer only for a sent quotation', async () => {
    const [draft, waiting, expired, rejected, cancelled] = [
      await api().deal(),
      await api().deal(),
      await api().deal(),
      await api().deal(),
      await api().deal(),
    ];
    await api().sent('rafiq', expired.id);
    api().clock.set('2026-12-17 10:00');
    await api().draft('rafiq', draft.id);
    await api().did('rafiq', await api().draft('rafiq', waiting.id, [['dining']]), 'ask');
    await api().did('rafiq', await api().sent('rafiq', rejected.id), 'reject');
    await api().sent('rafiq', cancelled.id);
    await api().lose('rafiq', cancelled.id);
    const found = [];
    for (const { id } of [draft, waiting, expired, rejected, cancelled]) {
      const before = await api().open(id);
      const quotation = before.quotations[0]!;
      const answers = [
        await api().step('rafiq', quotation, 'accept'),
        await api().step('rafiq', quotation, 'reject'),
      ];
      expect(statuses(answers)).toEqual([409, 409]);
      expect(await api().open(id)).toEqual(before);
      found.push(quotation.status);
    }
    expect(found).toEqual(['DRAFT', 'WAITING', 'EXPIRED', 'REJECTED', 'CANCELLED']);
  });
});
