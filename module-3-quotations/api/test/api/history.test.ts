import { expect, test } from '@jest/globals';
import { eq } from 'drizzle-orm';
import { databaseError } from '../../src/common/errors.js';
import { deals, historyEntries, productChanges, quotations } from '../../src/database/schema.js';
import type { HistoryPageView } from '../../src/deals/deal.view.js';
import { useApi } from './use-api.js';

const api = useApi();

test('shows every change with who and when', async () => {
  const { id } = await api().deal();
  api().clock.set('2026-12-01 11:00');
  const made = await api().draft('rafiq', id);
  const large = (await api().change('rafiq', made, [['dining']])).body.quotations[0]!;
  const asked = await api().did('rafiq', large, 'ask');
  api().clock.set('2026-12-02 09:00');
  const approved = await api().did('farida', asked, 'approve');
  const first = await api().did('rafiq', approved, 'send');
  const second = (await api().remake('rafiq', id, first.id)).body.deal.quotations[0]!;
  const smaller = (await api().change('rafiq', second, [['sofa']])).body.quotations[0]!;
  await api().did('rafiq', await api().did('rafiq', smaller, 'send'), 'accept');
  const story = await api().history(id);
  expect(story.map((e) => [e.kind, e.actor?.name, e.quotation?.number ?? null])).toEqual([
    ['DEAL_SAVED', 'Rafiq', null],
    ['QUOTATION_MADE', 'Rafiq', 1],
    ['QUOTATION_CHANGED', 'Rafiq', 1],
    ['APPROVAL_ASKED', 'Rafiq', 1],
    ['APPROVED', 'Farida', 1],
    ['SENT', 'Rafiq', 1],
    ['QUOTATION_MADE', 'Rafiq', 2],
    ['QUOTATION_CHANGED', 'Rafiq', 2],
    ['SENT', 'Rafiq', 2],
    ['REPLACED', 'Rafiq', 1],
    ['ACCEPTED', 'Rafiq', 2],
    ['DEAL_WON', 'Rafiq', null],
  ]);
  expect(story[3]!.happenedAt).toBe('2026-12-01T05:00:00.000Z');
  expect(story[4]!.happenedAt).toBe('2026-12-02T03:00:00.000Z');
});

test('shows an expiry in the history without a person', async () => {
  const { id } = await api().deal();
  await api().sent('rafiq', id);
  api().clock.set('2026-12-20 10:00');
  await api().draft('rafiq', id);
  expect((await api().history(id)).slice(2)).toMatchObject([
    { kind: 'SENT' },
    {
      kind: 'EXPIRED',
      happenedAt: '2026-12-16T17:59:59.999Z',
      actor: null,
      quotation: { number: 1 },
      amount: 60_000,
    },
    { kind: 'QUOTATION_MADE', quotation: { number: 2 } },
  ]);
  const path = `/deals/${id}/history?page=2&pageSize=3`;
  const { body } = await api().as('rafiq').get<HistoryPageView>(path);
  expect(body).toMatchObject({ page: 2, pageSize: 3, total: 5 });
  expect(body.items.map(({ kind }) => kind)).toEqual(['EXPIRED', 'QUOTATION_MADE']);
});

test('lets nobody change or delete history', async () => {
  const { id } = await api().deal();
  await api().draft('rafiq', id);
  const before = await api().history(id);
  for (const method of ['post', 'put', 'patch', 'delete'] as const) {
    for (const who of ['rafiq', 'farida'] as const) {
      const path = `/deals/${id}/history`;
      expect((await api().call(await api().tokenOf(who), method, path, {})).status).toBe(404);
    }
  }
  const { db } = api().database;
  const PERMISSION_DENIED = '42501';
  const codeOf = async (work: PromiseLike<unknown>) => {
    try {
      await work;
      return 'allowed';
    } catch (error) {
      return databaseError(error)?.code;
    }
  };
  const ofDeal = eq(historyEntries.dealId, id);
  const tries = [
    db.update(historyEntries).set({ words: 'x' }).where(ofDeal),
    db.delete(historyEntries).where(ofDeal),
    db.update(productChanges).set({ price: 1 }),
    db.delete(productChanges),
    db.delete(quotations),
    db.delete(deals),
  ];
  for (const work of tries) expect(await codeOf(work)).toBe(PERMISSION_DENIED);
  expect(await api().history(id)).toEqual(before);
});
