import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import { sql } from 'drizzle-orm';
import { statuses, TestApi } from './test-api.js';
import { temporaryDatabase } from './test-database.js';

const serverUrl = process.env.TEST_DATABASE_URL;
const ROUNDS = 5;

/** PGlite takes turns on one connection; only a real server runs two changes at once. */
const places: [string, () => Promise<TestApi>][] = [['in memory', () => TestApi.start()]];
if (serverUrl) {
  places.push([
    'on a PostgreSQL server',
    async () => TestApi.start(await temporaryDatabase(serverUrl)),
  ]);
}

describe.each(places)('at the same moment, %s', (_place, start) => {
  let api: TestApi;
  beforeAll(async () => {
    api = await start();
  });
  beforeEach(() => api.reset());
  afterAll(() => api.stop());

  test('lets only one of two changes at the same moment win', async () => {
    for (let round = 0; round < ROUNDS; round++) {
      const { id } = await api.deal();
      const sent = await api.sent('rafiq', id);
      const [accepted, lost] = await Promise.all([
        api.step('rafiq', sent, 'accept'),
        api.lose('rafiq', id),
      ]);
      const isWon = accepted.status === 200;
      expect(statuses([accepted, lost])).toEqual(isWon ? [200, 409] : [409, 200]);
      const deal = await api.open(id);
      expect(deal).toMatchObject(
        isWon
          ? {
              stage: 'WON',
              lostReason: null,
              wonAmount: 60_000,
              quotations: [{ status: 'ACCEPTED' }],
            }
          : { stage: 'LOST', wonAmount: null, quotations: [{ status: 'CANCELLED' }] },
      );
      expect((await api.history(id)).slice(3).map(({ kind }) => kind)).toEqual(
        isWon ? ['ACCEPTED', 'DEAL_WON'] : ['CANCELLED', 'DEAL_LOST'],
      );
    }
  });

  test('makes only one of two drafts', async () => {
    for (let round = 0; round < ROUNDS; round++) {
      const { id } = await api.deal();
      const answers = await Promise.all([
        api.make('rafiq', id, [['sofa']]),
        api.make('rafiq', id, [['small']]),
      ]);
      expect(statuses(answers).sort()).toEqual([201, 409]);
      expect((await api.open(id)).quotations).toHaveLength(1);
    }
  });

  test('never sends what the director did not approve', async () => {
    for (let round = 0; round < ROUNDS; round++) {
      const { id } = await api.deal();
      const draft = await api.draft('rafiq', id, [['dining']]);
      const approved = await api.did('farida', await api.did('rafiq', draft, 'ask'), 'approve');
      const answers = await Promise.all([
        api.step('rafiq', approved, 'send'),
        api.change('rafiq', approved, [['dining', 2]]),
      ]);
      expect(statuses(answers).sort()).toEqual([200, 409]);
      const [quotation] = (await api.open(id)).quotations;
      expect(quotation!.status === 'SENT').toBe(quotation!.total === 1_20_000);
    }
  });

  test('gives one name to one product', async () => {
    const add = () => api.as('farida').post('/products', { name: 'Armchair', price: 22_000 });
    expect(statuses(await Promise.all([add(), add()])).sort()).toEqual([201, 409]);
  });
});

(serverUrl ? describe : describe.skip)('the time limit, on a PostgreSQL server', () => {
  test('gives up on a held deal after 5 seconds, and carries on', async () => {
    const api = await TestApi.start(await temporaryDatabase(serverUrl!));
    await api.reset();
    const { id } = await api.deal();
    const started = Date.now();
    await api.database.transaction(async (tx) => {
      await tx.execute(sql`select 1 from deals where id = ${id} for update`);
      expect((await api.make('rafiq', id, [['sofa']])).status).toBe(500);
    });
    expect(Date.now() - started).toBeGreaterThan(4500);
    expect(Date.now() - started).toBeLessThan(8000);
    expect((await api.make('rafiq', id, [['sofa']])).status).toBe(201);
    await api.stop();
  });
});
