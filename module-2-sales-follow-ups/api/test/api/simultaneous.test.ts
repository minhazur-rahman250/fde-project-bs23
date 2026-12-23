import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import { sql } from 'drizzle-orm';
import { statuses, TestApi } from './test-api.js';
import { temporaryDatabase } from './test-database.js';

const serverUrl = process.env.TEST_DATABASE_URL;
const SUNDAY = '2026-12-13 11:00';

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

  test('accepts only one of two calls planned at the same moment', async () => {
    const [one, two] = [await api.lead('sumi'), await api.lead('sumi')];
    for (let minute = 10; minute < 15; minute++) {
      const when = `2026-12-13 11:${minute}`;
      const answers = await Promise.all([
        api.planAt('sumi', one.id, when),
        api.planAt('sumi', two.id, when),
      ]);
      expect(statuses(answers).sort()).toEqual([201, 409]);
    }
    expect((await api.list('sumi', 'UPCOMING')).total).toBe(5);
  });

  test('accepts only one of two answers at the same moment', async () => {
    const { id } = await api.lead('sumi');
    for (let round = 0; round < 5; round++) {
      const call = await api.planned('sumi', id, SUNDAY);
      const answers = await Promise.all([
        api.done('sumi', call.id),
        api.cancel('sumi', call.id),
        api.moveTo('sumi', call.id, SUNDAY),
      ]);
      expect(statuses(answers).filter((status) => status === 200)).toHaveLength(1);
    }
    expect(await api.history(id)).toHaveLength(1 + 5 * 2);
  });

  test('never hands over half a lead while the time is being taken', async () => {
    const mine = await api.lead('jamil');
    for (let round = 0; round < 5; round++) {
      const { id } = await api.lead('sumi');
      const when = `2026-12-13 1${round}:00`;
      await api.planned('sumi', id, when);
      const [given, planned] = await Promise.all([
        api.handOver(id, 'jamil'),
        api.planAt('jamil', mine.id, when),
      ]);
      expect(statuses([given, planned]).sort()).toEqual(
        given.status === 200 ? [200, 409] : [201, 409],
      );
      const [call] = await api.callsOf(id);
      expect(call!.salesperson.name).toBe(given.status === 200 ? 'Jamil' : 'Sumi');
    }
  });

  test('never leaves a planned call with a deactivated salesperson', async () => {
    const { id } = await api.lead('sumi');
    const [planned, closed] = await Promise.all([
      api.planAt('sumi', id, SUNDAY),
      api.as('rahim').post(`/salespeople/${api.ids.sumi}/deactivate`),
    ]);
    expect(planned.status === 201 && closed.status === 204).toBe(false);
  });
});

(serverUrl ? describe : describe.skip)('the time limit, on a PostgreSQL server', () => {
  test('gives up on a held lead after 5 seconds, and carries on', async () => {
    const api = await TestApi.start(await temporaryDatabase(serverUrl!));
    await api.reset();
    const { id } = await api.lead('sumi');
    const started = Date.now();
    await api.database.transaction(async (tx) => {
      await tx.execute(sql`select 1 from leads where id = ${id} for update`);
      expect((await api.planAt('sumi', id, SUNDAY)).status).toBe(500);
    });
    expect(Date.now() - started).toBeGreaterThan(4500);
    expect(Date.now() - started).toBeLessThan(8000);
    expect((await api.planAt('sumi', id, SUNDAY)).status).toBe(201);
    await api.stop();
  });
});
