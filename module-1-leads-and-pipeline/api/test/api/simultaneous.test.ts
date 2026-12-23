import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import { sql } from 'drizzle-orm';
import { RINA, TestApi } from './test-api.js';
import { temporaryDatabase } from './test-database.js';

const serverUrl = process.env.TEST_DATABASE_URL;

/** PGlite takes turns on one connection; only a real server runs two changes at once. */
const places: [string, () => Promise<TestApi>][] = [['in memory', () => TestApi.start()]];
if (serverUrl) {
  places.push([
    'on a PostgreSQL server',
    async () => TestApi.start(await temporaryDatabase(serverUrl)),
  ]);
}

describe.each(places)('two people at the same moment, %s', (_place, start) => {
  let api: TestApi;
  beforeAll(async () => {
    api = await start();
  });
  beforeEach(() => api.reset());
  afterAll(() => api.stop());

  test('keeps one lead when a phone is saved twice at once', async () => {
    for (let round = 0; round < 5; round++) {
      const phone = `0191100000${round}`;
      const answers = await Promise.all([
        api.as('karim').post('/leads', { ...RINA, phone }),
        api.as('sumi').post('/leads', { ...RINA, phone }),
      ]);
      expect(answers.map(({ status }) => status).sort()).toEqual([201, 409]);
      expect(await api.leadsWithPhone(phone)).toBe(1);
    }
  });

  test('applies one of two moves that arrive together', async () => {
    for (let round = 0; round < 5; round++) {
      const { id } = await api.lead('karim', { phone: `0191100000${round}` });
      await api.move('karim', id, 'PROPOSAL_SENT');
      const answers = await Promise.all([
        api.move('karim', id, 'WON'),
        api.move('farhana', id, 'LOST', { lostReason: 'NO_ANSWER' }),
      ]);
      expect(answers.map(({ status }) => status).sort()).toEqual([200, 409]);
      expect(await api.history(id)).toHaveLength(2);
    }
  });

  test('keeps one of two edits made on the same version', async () => {
    const lead = await api.lead('karim');
    const edit = (who: 'karim' | 'farhana', amount: number) =>
      api.as(who).patch(`/leads/${lead.id}`, { version: lead.version, amount });
    const answers = await Promise.all([edit('karim', 1), edit('farhana', 2)]);
    expect(answers.map(({ status }) => status).sort()).toEqual([200, 409]);
    expect((await api.open(lead.id)).version).toBe(2);
  });
});

(serverUrl ? describe : describe.skip)('the time limit, on a PostgreSQL server', () => {
  test('gives up on a held lead after 5 seconds, and carries on', async () => {
    const api = await TestApi.start(await temporaryDatabase(serverUrl!));
    await api.reset();
    const { id } = await api.lead('karim');
    const started = Date.now();
    await api.database.transaction(async (tx) => {
      await tx.execute(sql`select 1 from leads where id = ${id} for update`);
      expect((await api.move('karim', id, 'PROPOSAL_SENT')).status).toBe(500);
    });
    expect(Date.now() - started).toBeGreaterThan(4500);
    expect(Date.now() - started).toBeLessThan(8000);
    expect((await api.move('karim', id, 'PROPOSAL_SENT')).status).toBe(200);
    await api.stop();
  });
});
