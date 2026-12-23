import { expect, test } from '@jest/globals';
import { eq } from 'drizzle-orm';
import { databaseError } from '../../src/common/errors.js';
import { historyEntries, leads } from '../../src/database/schema.js';
import type { HistoryPageView } from '../../src/leads/lead.view.js';
import { useApi } from './use-api.js';

const api = useApi();

test('shows everything that happened in order', async () => {
  const { id } = await api().lead('sumi');
  const call = await api().planned('sumi', id, '2026-12-13 11:00');
  await api().moveTo('sumi', call.id, '2026-12-12 09:00');
  api().clock.set('2026-12-12 09:00');
  await api().done('sumi', call.id);
  api().clock.set('2026-12-12 09:05');
  await api().handOver(id, 'jamil');
  const story = await api().history(id, 'jamil');
  expect(story.map(({ kind, actor }) => [kind, actor.name])).toEqual([
    ['LEAD_SAVED', 'Sumi'],
    ['CALL_PLANNED', 'Sumi'],
    ['CALL_MOVED', 'Sumi'],
    ['CALL_DONE', 'Sumi'],
    ['HANDED_OVER', 'Rahim'],
  ]);
  expect(story[4]).toMatchObject({
    happenedAt: '2026-12-12T03:05:00.000Z',
    from: { name: 'Sumi' },
    to: { name: 'Jamil' },
    words: null,
  });
  expect(story[3]).toMatchObject({ words: 'They want 100 M and 50 L', from: null });
});

test('pages the history', async () => {
  const { id } = await api().lead('sumi');
  await api().planned('sumi', id, '2026-12-13 11:00');
  const path = `/leads/${id}/history?page=2&pageSize=1`;
  const { body } = await api().as('sumi').get<HistoryPageView>(path);
  expect(body).toMatchObject({ page: 2, pageSize: 1, total: 2, items: [{ kind: 'CALL_PLANNED' }] });
});

test('lets nobody change the history', async () => {
  const { id } = await api().lead('sumi');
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
  const ofLead = eq(historyEntries.leadId, id);
  const change = db.update(historyEntries).set({ words: 'x' }).where(ofLead);
  expect(await codeOf(change)).toBe(PERMISSION_DENIED);
  expect(await codeOf(db.delete(historyEntries).where(ofLead))).toBe(PERMISSION_DENIED);
  expect(await codeOf(db.delete(leads))).toBe(PERMISSION_DENIED);
  expect(await api().history(id)).toHaveLength(1);
});
