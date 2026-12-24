import { describe, expect, jest, test } from '@jest/globals';
import { HistoryRepository } from '../../src/database/history.repository.js';
import type { NumbersView } from '../../src/numbers/numbers.module.js';
import type { Wanted } from './test-api.js';
import { useApi } from './use-api.js';

const api = useApi();
const numbers = async (month = '') => {
  const path = `/numbers${month && `?month=${month}`}`;
  return (await api().as('farida').get<NumbersView>(path)).body;
};

describe('accepting', () => {
  test('wins the deal and cancels its other quotations', async () => {
    const { id } = await api().deal();
    const first = await api().sent('rafiq', id, [['small']]);
    await api().draft('rafiq', id);
    api().clock.set('2026-12-03 12:00');
    const { status, body } = await api().step('rafiq', first, 'accept');
    expect(status).toBe(200);
    expect(body).toMatchObject({
      stage: 'WON',
      wonAmount: 45_000,
      closedAt: '2026-12-03T06:00:00.000Z',
    });
    expect(await api().statusesOf(id)).toEqual(['ACCEPTED', 'CANCELLED']);
    const told = (await api().history(id)).slice(-3);
    expect(told).toMatchObject([
      { kind: 'ACCEPTED', quotation: { number: 1 }, amount: 45_000 },
      { kind: 'CANCELLED', quotation: { number: 2 } },
      { kind: 'DEAL_WON', quotation: null, amount: 45_000 },
    ]);
  });

  test('keeps rejected and expired versions as they were', async () => {
    const { id } = await api().deal();
    await api().did('rafiq', await api().sent('rafiq', id), 'reject');
    await api().sent('rafiq', id);
    api().clock.set('2026-12-20 10:00');
    await api().did('rafiq', await api().sent('rafiq', id), 'accept');
    expect(await api().statusesOf(id)).toEqual(['REJECTED', 'EXPIRED', 'ACCEPTED']);
  });

  test('accepts all at once or not at all', async () => {
    const { id } = await api().deal();
    const sent = await api().sent('rafiq', id);
    await api().draft('rafiq', id);
    const before = [await api().open(id), await api().history(id)];
    const history = api().app.get(HistoryRepository, { strict: false });
    const broken = jest.spyOn(history, 'insert').mockRejectedValue(new Error('no room'));
    expect((await api().step('rafiq', sent, 'accept')).status).toBe(500);
    broken.mockRestore();
    expect([await api().open(id), await api().history(id)]).toEqual(before);
    expect((await api().step('rafiq', sent, 'accept')).status).toBe(200);
  });
});

describe('the numbers of a month', () => {
  test('shows the deals won, their total and the accepted quotations', async () => {
    const wanted: Wanted = [['sofa']];
    for (let count = 0; count < 7; count++) await api().won(count % 2 ? 'mitu' : 'rafiq', wanted);
    for (let count = 0; count < 11; count++) {
      const sent = await api().sent('rafiq', (await api().deal()).id);
      if (count < 3) await api().did('rafiq', sent, 'reject');
    }
    const december = { month: '2026-12', won: 7, total: 4_20_000, sent: 18, accepted: 7 };
    expect(await numbers('2026-12')).toEqual(december);
    // The present month is shown when none is chosen.
    expect(await numbers()).toEqual(december);
    const empty = { month: '2026-10', won: 0, total: 0, sent: 0, accepted: 0 };
    expect(await numbers('2026-10')).toEqual(empty);
    expect((await api().as('farida').get('/numbers?month=December')).status).toBe(422);
  });

  test('counts the accepted total and not the expected amount', async () => {
    await api().won('rafiq', [['small'], ['cushion', 2]], { expectedAmount: 80_000 });
    expect(await numbers('2026-12')).toMatchObject({ won: 1, total: 48_000 });
  });

  test('counts a deal in its Dhaka month', async () => {
    api().clock.set('2026-11-30 23:59');
    await api().won('rafiq', [['small']]);
    api().clock.set('2026-12-01 00:00');
    await api().won('rafiq', [['sofa']]);
    expect(await numbers('2026-11')).toMatchObject({ won: 1, total: 45_000 });
    expect(await numbers('2026-12')).toMatchObject({ won: 1, total: 60_000 });
  });

  test('counts a sent quotation in the month it was sent', async () => {
    api().clock.set('2026-11-28 10:00');
    const sent = await api().sent('rafiq', (await api().deal()).id);
    api().clock.set('2026-12-03 10:00');
    await api().did('rafiq', sent, 'accept');
    expect(await numbers('2026-11')).toMatchObject({ won: 0, total: 0, sent: 1, accepted: 1 });
    expect(await numbers('2026-12')).toMatchObject({ won: 1, total: 60_000, sent: 0, accepted: 0 });
  });

  test('lists the deals won in a month', async () => {
    api().clock.set('2026-11-20 10:00');
    const november = await api().won();
    api().clock.set('2026-12-02 10:00');
    const december = await api().won('mitu');
    await api().lost();
    const wonIn = async (month: string) =>
      (await api().deals('farida', `?wonIn=${month}`)).items.map(({ id }) => id);
    expect(await wonIn('2026-11')).toEqual([november.id]);
    expect(await wonIn('2026-12')).toEqual([december.id]);
  });
});
