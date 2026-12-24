import { describe, expect, test } from '@jest/globals';
import { HASAN, statuses, wrongFields } from './test-api.js';
import { useApi } from './use-api.js';

const api = useApi();

describe('saving', () => {
  test("saves a deal as New and as the salesperson's own", async () => {
    const deal = await api().deal('rafiq', { phone: '01711-000000' });
    expect(deal).toMatchObject({
      ...HASAN,
      stage: 'NEW',
      salesperson: { id: api().ids.rafiq, name: 'Rafiq' },
      createdAt: '2026-12-01T04:00:00.000Z',
      quotations: [],
      wonAmount: null,
      lostReason: null,
      closedAt: null,
    });
    expect(await api().open(deal.id, 'rafiq')).toEqual(deal);
  });

  test('names every wrong field of a deal', async () => {
    const save = async (body: object) => wrongFields(await api().as('rafiq').post('/deals', body));
    expect(await save({ customer: ' ', phone: '123', expectedAmount: 0 })).toEqual({
      customer: 'REQUIRED',
      phone: 'NOT_A_PHONE',
      note: 'REQUIRED',
      expectedAmount: 'NOT_AN_AMOUNT',
    });
    const long = { customer: 'x'.repeat(101), note: 'x'.repeat(1001) };
    expect(await save({ ...HASAN, ...long })).toEqual({ customer: 'TOO_LONG', note: 'TOO_LONG' });
    for (const expectedAmount of [10.5, -1, '80000', 1_00_00_00_001]) {
      expect(await save({ ...HASAN, expectedAmount })).toEqual({ expectedAmount: 'NOT_AN_AMOUNT' });
    }
    expect(await save({ ...HASAN, expectedAmount: null })).toEqual({ expectedAmount: 'REQUIRED' });
    expect((await api().deals('rafiq')).total).toBe(0);
  });

  test('keeps a Bangla name exactly', async () => {
    const { id } = await api().deal('rafiq', { customer: 'হাসান সাহেব' });
    expect((await api().open(id)).customer).toBe('হাসান সাহেব');
  });

  test('offers no way to set Won by hand', async () => {
    const { id } = await api().deal();
    await api().sent('rafiq', id);
    const rafiq = api().as('rafiq');
    const answers = [
      await rafiq.patch(`/deals/${id}`, { version: 1, stage: 'WON' }),
      await rafiq.post('/deals', { ...HASAN, stage: 'WON' }),
    ];
    for (const answer of answers) {
      expect(answer.status).toBe(422);
      expect(wrongFields(answer)).toEqual({ stage: 'NOT_KNOWN' });
    }
    expect((await api().deals('rafiq')).counts).toEqual({ NEW: 0, QUOTED: 1, WON: 0, LOST: 0 });
  });
});

describe('correcting', () => {
  test('changes a deal while it is open', async () => {
    const { id } = await api().deal();
    const edit = (body: object) => api().as('rafiq').patch(`/deals/${id}`, body);
    expect((await edit({ version: 1, note: 'two sofas' })).status).toBe(200);
    await api().sent('rafiq', id);
    const wanted = { expectedAmount: 1_50_000, phone: '+880 1822 000000' };
    expect((await edit({ version: 2, ...wanted })).status).toBe(200);
    expect(await api().open(id)).toMatchObject({
      customer: 'Mr Hasan',
      note: 'two sofas',
      expectedAmount: 1_50_000,
      phone: '01822000000',
      stage: 'QUOTED',
      version: 3,
    });
    const edits = (await api().history(id)).filter(({ kind }) => kind === 'DEAL_EDITED');
    expect(edits.map(({ changes }) => changes)).toEqual([
      [{ field: 'note', from: 'a sofa set', to: 'two sofas' }],
      [
        { field: 'phone', from: '01711000000', to: '01822000000' },
        { field: 'expectedAmount', from: '80000', to: '150000' },
      ],
    ]);
  });

  test('saves nothing when nothing is different', async () => {
    const { id } = await api().deal();
    const same = { version: 1, ...HASAN, phone: '01711-000000' };
    expect((await api().as('rafiq').patch(`/deals/${id}`, same)).body).toMatchObject({
      version: 1,
    });
    expect(await api().history(id)).toHaveLength(1);
  });

  test('refuses an edit when the deal has changed', async () => {
    const { id } = await api().deal();
    const edit = (note: string) => api().as('rafiq').patch(`/deals/${id}`, { version: 1, note });
    expect((await edit('first')).status).toBe(200);
    const second = await edit('second');
    expect(second.status).toBe(409);
    expect(second.body).toMatchObject({ code: 'DEAL_CHANGED' });
    expect((await api().open(id)).note).toBe('first');
  });

  test('refuses to change a Won or Lost deal', async () => {
    for (const deal of [await api().won(), await api().lost()]) {
      const answer = await api()
        .as('rafiq')
        .patch(`/deals/${deal.id}`, { version: deal.version, note: 'other' });
      expect(answer.status).toBe(409);
      expect(answer.body).toMatchObject({ code: 'DEAL_CLOSED' });
      expect(await api().open(deal.id)).toEqual(deal);
    }
  });
});

describe('finding', () => {
  test('lists deals by stage with the count of each', async () => {
    await api().deal('mitu');
    await api().deal('mitu');
    await api().sent('mitu', (await api().deal('mitu')).id);
    await api().won('mitu');
    await api().lost('mitu');
    const counts = { NEW: 2, QUOTED: 1, WON: 1, LOST: 1 };
    for (const [stage, total] of Object.entries(counts)) {
      const page = await api().deals('mitu', `?stage=${stage}`);
      expect(page).toMatchObject({ total, counts });
      expect(page.items.map((deal) => deal.stage)).toEqual(Array(total).fill(stage));
    }
    expect((await api().deals('mitu')).total).toBe(5);
    expect((await api().deals('mitu', '?stage=QUOTED')).items[0]!.latest).toEqual({
      number: 1,
      status: 'SENT',
      total: 60_000,
    });
  });

  test("finds a deal by part of the customer's name", async () => {
    await api().deal('mitu');
    await api().deal('mitu', { customer: 'হাসান সাহেব' });
    const names = async (q: string) => {
      const { items } = await api().deals('mitu', `?q=${encodeURIComponent(q)}`);
      return items.map(({ customer }) => customer);
    };
    expect(await names('hasan')).toEqual(['Mr Hasan']);
    expect(await names('হাসান')).toEqual(['হাসান সাহেব']);
    expect(await names('nobody')).toEqual([]);
    expect(await names('a\0b')).toEqual([]);
  });

  test('finds a name written in another Unicode form', async () => {
    // One letter can be stored as one sign or as two that look the same.
    for (const [one, two] of [
      ['\u09dc', '\u09a1\u09bc'],
      ['\u00e9', 'e\u0301'],
    ] as const) {
      await api().deal('mitu', { customer: `Zed ${one}` });
      await api().deal('mitu', { customer: `Zed ${two}` });
      for (const q of [one, two]) {
        const { items } = await api().deals('mitu', `?q=${encodeURIComponent(q)}`);
        expect(items).toHaveLength(2);
      }
    }
  });

  test('finds a deal by part of the phone', async () => {
    await api().deal('mitu');
    await api().deal('mitu', { phone: '01822333444' });
    for (const q of ['1711-000', '০১৭১১', '+880 1711']) {
      const { items } = await api().deals('mitu', `?q=${encodeURIComponent(q)}`);
      expect(items.map(({ phone }) => phone)).toEqual(['01711000000']);
    }
  });

  test('lists deals in pages, newest first', async () => {
    for (let count = 1; count <= 25; count++) {
      api().clock.set(`2026-12-01 10:${String(count).padStart(2, '0')}`);
      await api().deal('mitu', { customer: `Customer ${count}` });
    }
    const [one, two] = [await api().deals('mitu'), await api().deals('mitu', '?page=2')];
    expect([one.items.length, two.items.length, one.total]).toEqual([20, 5, 25]);
    const names = [...one.items, ...two.items].map(({ customer }) => customer);
    expect(names).toEqual(Array.from({ length: 25 }, (_, i) => `Customer ${25 - i}`));
  });

  test('searches for signs as they are typed', async () => {
    await api().deal('mitu', { customer: '100% Cotton House' });
    await api().deal('mitu', { customer: 'snake_case Ltd' });
    await api().deal('mitu');
    const total = async (q: string) =>
      (await api().deals('mitu', `?q=${encodeURIComponent(q)}`)).items.map((d) => d.customer);
    expect(await total('%')).toEqual(['100% Cotton House']);
    expect(await total('_')).toEqual(['snake_case Ltd']);
    expect(await total('\\')).toEqual([]);
  });

  test('refuses a search it does not know', async () => {
    const wrong = await api().as('mitu').get('/deals?stage=OPEN&wonIn=2026-13&page=0&pageSize=101');
    expect(wrong.status).toBe(422);
    expect(wrongFields(wrong)).toEqual({
      stage: 'NOT_VALID',
      wonIn: 'NOT_A_MONTH',
      page: 'NOT_VALID',
      pageSize: 'NOT_VALID',
    });
  });
});

describe('losing', () => {
  test('marks a deal Lost and cancels its open quotations', async () => {
    const { id } = await api().deal();
    await api().did('rafiq', await api().sent('rafiq', id), 'reject');
    await api().sent('rafiq', id, [['small']]);
    await api().draft('rafiq', id, [['cushion']]);
    const { status, body } = await api().lose('rafiq', id);
    expect(status).toBe(200);
    expect(body).toMatchObject({ stage: 'LOST', lostReason: 'bought elsewhere', wonAmount: null });
    expect(await api().statusesOf(id)).toEqual(['REJECTED', 'CANCELLED', 'CANCELLED']);
    const told = (await api().history(id)).slice(-3).map(({ kind }) => kind);
    expect(told).toEqual(['CANCELLED', 'CANCELLED', 'DEAL_LOST']);
  });

  test('cancels a waiting quotation of a lost deal', async () => {
    const { id } = await api().deal();
    await api().did('rafiq', await api().draft('rafiq', id, [['dining']]), 'ask');
    await api().lose('rafiq', id);
    expect(await api().statusesOf(id)).toEqual(['CANCELLED']);
    const waiting = await api().as('farida').get<{ total: number }>('/quotations/waiting');
    expect(waiting.body.total).toBe(0);
  });

  test('refuses Lost without a reason', async () => {
    const { id } = await api().deal();
    for (const body of [{}, { reason: '  ' }]) {
      const answer = await api().as('rafiq').post(`/deals/${id}/lost`, body);
      expect(answer.status).toBe(422);
      expect(wrongFields(answer)).toEqual({ reason: 'REQUIRED' });
    }
    expect((await api().open(id)).stage).toBe('NEW');
  });

  test('refuses to lose a deal that is closed', async () => {
    const closed = [await api().won(), await api().lost()];
    const answers = [];
    for (const { id } of closed) answers.push(await api().lose('rafiq', id, 'again'));
    expect(statuses(answers)).toEqual([409, 409]);
    expect(await api().open(closed[0]!.id)).toEqual(closed[0]);
  });
});
