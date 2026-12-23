import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import bcrypt from 'bcryptjs';
import { hashPassword } from '../../src/auth/passwords.js';
import { databaseError } from '../../src/common/errors.js';
import { waitForDatabase, type Db } from '../../src/database/database.js';
import { calls, historyEntries, leads, users } from '../../src/database/schema.js';
import { seedDatabase } from '../../src/database/seed.js';
import { listOf } from '../../src/domain/calls.js';
import { inMemoryDatabase, type TestDatabase } from './test-database.js';

const NOW = new Date('2026-12-10T04:00:00Z');
const PASSWORD = 'Tshirts#2026';
let store: TestDatabase;
let db: Db;

const seed = () => seedDatabase(store.database, NOW, () => hashPassword(PASSWORD));

beforeAll(async () => {
  store = await inMemoryDatabase();
  db = store.database.db;
});
beforeEach(() => store.asOwner('truncate history_entries, calls, leads, sessions, users'));
afterAll(() => store.database.close());

describe('seed data', () => {
  test('has three people, every list, a done call and Bangla text', async () => {
    expect(await seed()).toBe(true);
    const people = await db.select().from(users);
    expect(people.map(({ name }) => name).sort()).toEqual(['Jamil', 'Rahim', 'Sumi']);
    const all = await db.select().from(calls);
    const planned = all.filter(({ state }) => state === 'PLANNED');
    const lists = new Set(planned.map(({ dueAt }) => listOf(dueAt, NOW)));
    expect(lists).toEqual(new Set(['OVERDUE', 'TODAY', 'UPCOMING']));
    expect(all.length - planned.length).toBe(1);
    expect((await db.select().from(leads)).some(({ name }) => /[ঀ-৿]/.test(name))).toBe(true);
  });

  test('tells its history in the order of time', async () => {
    await seed();
    for (const { id } of await db.select().from(leads)) {
      const story = await db.select().from(historyEntries).orderBy(historyEntries.id);
      const times = story.filter(({ leadId }) => leadId === id).map((e) => e.happenedAt.getTime());
      expect(times).toEqual([...times].sort((a, b) => a - b));
      expect(times.length).toBeGreaterThan(0);
    }
  });

  test('is added only once', async () => {
    await seed();
    expect(await seed()).toBe(false);
    expect(await db.$count(users)).toBe(3);
  });

  test('stores passwords only as slow hashes', async () => {
    await seed();
    for (const { passwordHash } of await db.select().from(users)) {
      expect(passwordHash).toMatch(/^\$2[aby]\$12\$/);
      expect(passwordHash).not.toContain(PASSWORD);
      expect(await bcrypt.compare(PASSWORD, passwordHash)).toBe(true);
    }
  });
});

describe('the database itself refuses', () => {
  const problemOf = async (work: PromiseLike<unknown>) => {
    try {
      await work;
      return null;
    } catch (error) {
      return databaseError(error)?.constraint;
    }
  };
  const DUE = new Date('2026-12-13T05:00:00Z');
  const finished = { state: 'DONE' as const, outcome: 'Fine', finishedAt: NOW };

  test.each([
    [{}, null],
    [{ dueAt: new Date(DUE.getTime() + 1000) }, 'calls_whole_minute'],
    [{ state: 'DONE' as const }, 'calls_finished'],
    [{ outcome: 'Fine' }, 'calls_finished'],
    [{ ...finished, finishedAt: null }, 'calls_finished'],
    [finished, null],
    [{ kind: 'VISIT' as 'CALL' }, 'calls_kind'],
  ])('a call with %p: %p', async (other, constraint) => {
    await seed();
    const [lead] = await db.select().from(leads);
    const call = { leadId: lead!.id, salespersonId: lead!.salespersonId, kind: 'CALL' as const };
    const work = db.insert(calls).values({ ...call, dueAt: DUE, note: 'x', ...other });
    expect(await problemOf(work)).toBe(constraint);
  });

  test('a history entry that lacks its call', async () => {
    await seed();
    const [lead] = await db.select().from(leads);
    const entry = { leadId: lead!.id, actorId: lead!.salespersonId, happenedAt: NOW };
    const work = db.insert(historyEntries).values({ ...entry, kind: 'CALL_DONE', words: 'Fine' });
    expect(await problemOf(work)).toBe('history_entries_call');
  });
});

describe('waiting for the database at start', () => {
  test('goes on once it answers', async () => {
    let tries = 0;
    const ping = () => (++tries < 3 ? Promise.reject(new Error('away')) : Promise.resolve());
    const lines: string[] = [];
    await waitForDatabase({ ping }, (line) => lines.push(line), 1);
    expect(lines).toHaveLength(2);
  });

  test('gives up after 30 tries', async () => {
    const ping = () => Promise.reject(new Error('away'));
    await expect(waitForDatabase({ ping }, () => undefined, 1)).rejects.toThrow('could not be');
  });
});
