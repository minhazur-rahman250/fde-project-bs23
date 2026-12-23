import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import bcrypt from 'bcryptjs';
import { eq, sql } from 'drizzle-orm';
import { databaseError } from '../../src/common/errors.js';
import { waitForDatabase, type Database } from '../../src/database/database.js';
import { historyEntries, leads, users } from '../../src/database/schema.js';
import { seedDatabase } from '../../src/database/seed.js';
import { isWaiting } from '../../src/domain/waiting.js';
import { inMemoryDatabase } from './test-database.js';

const NOW = new Date('2026-12-09T04:00:00Z');
const PASSWORD = 'Lilies#2026';
let database: Database;

const seed = () => seedDatabase(database, NOW, () => bcrypt.hash(PASSWORD, 12));

beforeAll(async () => {
  database = await inMemoryDatabase();
});
beforeEach(() => database.db.execute(sql`truncate history_entries, leads, users`));
afterAll(() => database.close());

describe('seed data', () => {
  test('has the three people, every step, a Waiting lead and a Bangla name', async () => {
    expect(await seed()).toBe(true);
    const people = await database.db.select().from(users);
    expect(people.map((user) => user.name).sort()).toEqual(['Farhana', 'Karim', 'Sumi']);
    const all = await database.db.select().from(leads);
    expect(new Set(all.map((lead) => lead.step)).size).toBe(4);
    expect(all.some((lead) => isWaiting(lead.step, lead.lastTouchedAt, NOW))).toBe(true);
    expect(all.some((lead) => /[ঀ-৿]/.test(lead.name))).toBe(true);
  });

  test('has history that ends at the step of each lead', async () => {
    await seed();
    for (const lead of await database.db.select().from(leads)) {
      const entries = await database.db
        .select()
        .from(historyEntries)
        .where(eq(historyEntries.leadId, lead.id))
        .orderBy(historyEntries.happenedAt);
      expect(entries.at(-1)?.toStep ?? 'NEW').toBe(lead.step);
      expect(entries).toHaveLength(lead.version - 1);
    }
  });

  test('is added only once', async () => {
    await seed();
    expect(await seed()).toBe(false);
    expect(await database.db.$count(users)).toBe(3);
    expect(await database.db.$count(leads)).toBe(5);
  });

  test('stores passwords only as hashes', async () => {
    await seed();
    for (const { passwordHash } of await database.db.select().from(users)) {
      expect(passwordHash).toMatch(/^\$2[aby]\$12\$/);
      expect(passwordHash).not.toContain(PASSWORD);
      expect(await bcrypt.compare(PASSWORD, passwordHash)).toBe(true);
    }
  });
});

describe('the database itself refuses', () => {
  const person = async (name = 'Karim') => {
    const [saved] = await database.db
      .insert(users)
      .values({
        name,
        email: `${name.toLowerCase()}@acme.test`,
        passwordHash: 'x',
        role: 'SALESPERSON',
        createdAt: NOW,
      })
      .returning();
    return saved!.id;
  };
  const add = (salespersonId: string, other: Partial<typeof leads.$inferInsert>) =>
    database.db.insert(leads).values({
      name: 'Rina',
      phone: '01711000000',
      source: 'PHONE',
      amountTaka: 50000,
      salespersonId,
      cameInAt: NOW,
      lastTouchedAt: NOW,
      ...other,
    });
  const constraintOf = async (work: PromiseLike<unknown>) => {
    try {
      await work;
      return null;
    } catch (error) {
      return databaseError(error)?.constraint;
    }
  };

  test.each([
    [{ phone: '01711-000000' }, 'leads_phone_standard'],
    [{ amountTaka: 0 }, 'leads_amount'],
    [{ amountTaka: 1_000_000_000 }, 'leads_amount'],
    [{ step: 'LOST' as const }, 'leads_lost_reason'],
    [{ lostReason: 'NO_ANSWER' as const }, 'leads_lost_reason'],
    [{ step: 'LOST' as const, lostReason: 'OTHER' as const }, 'leads_lost_reason_text'],
    [{ step: 'SOLD' as 'WON' }, 'leads_step'],
  ])('a lead with %p', async (other, constraint) => {
    const karim = await person();
    expect(await constraintOf(add(karim, {}))).toBeNull();
    expect(await constraintOf(add(karim, { phone: '01822000000', ...other }))).toBe(constraint);
  });

  test('a second lead with one phone', async () => {
    const karim = await person();
    await add(karim, {});
    expect(await constraintOf(add(karim, {}))).toBe('leads_phone_unique');
  });

  test('a history entry without both steps', async () => {
    const karim = await person();
    await add(karim, {});
    const [lead] = await database.db.select().from(leads);
    const entry = { leadId: lead!.id, actorId: karim, happenedAt: NOW };
    const work = database.db
      .insert(historyEntries)
      .values({ ...entry, kind: 'STEP', toStep: 'WON' });
    expect(await constraintOf(work)).toBe('history_entries_kind');
  });
});

describe('waiting for the database at start', () => {
  test('goes on once it answers', async () => {
    let tries = 0;
    const ping = () => (++tries < 3 ? Promise.reject(new Error('away')) : Promise.resolve());
    const lines: string[] = [];
    await waitForDatabase({ ping }, (line) => lines.push(line), 1);
    expect(tries).toBe(3);
    expect(lines).toHaveLength(2);
  });

  test('gives up after 30 tries', async () => {
    const ping = () => Promise.reject(new Error('away'));
    await expect(waitForDatabase({ ping }, () => undefined, 1)).rejects.toThrow('DATABASE_URL');
  });
});
