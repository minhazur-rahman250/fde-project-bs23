import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { hashPassword } from '../../src/auth/passwords.js';
import { databaseError } from '../../src/common/errors.js';
import { waitForDatabase, type Db } from '../../src/database/database.js';
import {
  deals,
  historyEntries,
  products,
  quotationLines,
  quotations,
  users,
} from '../../src/database/schema.js';
import { seedDatabase } from '../../src/database/seed.js';
import { statusNow } from '../../src/domain/quotations.js';
import { inMemoryDatabase, type TestDatabase } from './test-database.js';

const NOW = new Date('2026-12-10T04:00:00Z');
const PASSWORD = 'Teakwood#2026';
let store: TestDatabase;
let db: Db;

/** A low cost keeps the tests fast; one test uses the real way of hashing. */
const seed = (hash = () => bcrypt.hash(PASSWORD, 4)) => seedDatabase(store.database, NOW, hash);

beforeAll(async () => {
  store = await inMemoryDatabase();
  db = store.database.db;
});
beforeEach(() =>
  store.asOwner(
    'truncate history_entries, quotation_lines, quotations, deals, product_changes, products, sessions, users',
  ),
);
afterAll(() => store.database.close());

describe('seed data', () => {
  test('has three people, every stage, a waiting and an expired quotation and Bangla text', async () => {
    expect(await seed()).toBe(true);
    const people = await db.select().from(users);
    expect(people.map(({ name }) => name).sort()).toEqual(['Farida', 'Mitu', 'Rafiq']);
    const all = await db.select().from(deals);
    expect(new Set(all.map(({ stage }) => stage))).toEqual(
      new Set(['NEW', 'QUOTED', 'WON', 'LOST']),
    );
    expect(all.some(({ customer }) => /[ঀ-৿]/.test(customer))).toBe(true);
    const versions = await db.select().from(quotations);
    const statuses = new Set(versions.map((version) => statusNow(version, NOW)));
    expect(statuses).toEqual(new Set(['WAITING', 'SENT', 'ACCEPTED', 'REJECTED', 'EXPIRED']));
  });

  test('adds up its quotations and tells its history in the order of time', async () => {
    await seed();
    for (const { id, total } of await db.select().from(quotations)) {
      const lines = await db
        .select()
        .from(quotationLines)
        .where(eq(quotationLines.quotationId, id));
      expect(lines.reduce((sum, line) => sum + line.price * line.quantity, 0)).toBe(total);
    }
    for (const { id } of await db.select().from(deals)) {
      const story = await db
        .select()
        .from(historyEntries)
        .where(eq(historyEntries.dealId, id))
        .orderBy(historyEntries.id);
      const times = story.map(({ happenedAt }) => happenedAt.getTime());
      expect(times).toEqual([...times].sort((a, b) => a - b));
      expect(times.length).toBeGreaterThan(0);
      expect(times.at(-1)).toBeLessThan(NOW.getTime());
    }
  });

  test('is added only once', async () => {
    await seed();
    expect(await seed()).toBe(false);
    expect(await db.$count(users)).toBe(3);
  });

  test('stores passwords only as slow hashes', async () => {
    await seed(() => hashPassword(PASSWORD));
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
  const dealOf = async (customer: string) =>
    (await db.select().from(deals).where(eq(deals.customer, customer)))[0]!;
  const sent = { status: 'SENT' as const, sentAt: NOW, validUntil: NOW };

  test.each([
    [{}, null],
    [sent, null],
    [{ number: 0, total: 0 }, 'quotations_total'],
    [{ askedAt: NOW }, 'quotations_waiting'],
    [{ status: 'WAITING' as const }, 'quotations_waiting'],
    [{ approvedAt: NOW }, 'quotations_approved'],
    [{ ...sent, total: 1_00_001 }, 'quotations_approval_needed'],
    [{ ...sent, total: 1_00_000 }, null],
    [{ status: 'SENT' as const }, 'quotations_sent'],
    [{ status: 'REJECTED' as const, closedAt: NOW }, 'quotations_sent'],
    [{ ...sent, closedAt: NOW }, 'quotations_closed'],
    [{ status: 'CANCELLED' as const }, 'quotations_closed'],
    [{ ...sent, status: 'OPEN' as 'SENT', closedAt: NOW }, 'quotations_status'],
  ])('a quotation with %p: %p', async (other, constraint) => {
    await seed();
    const { id: dealId } = await dealOf('রহিমা বেগম');
    const values = { dealId, number: 1, total: 5, createdAt: NOW, ...other };
    expect(await problemOf(db.insert(quotations).values(values))).toBe(constraint);
  });

  test('a second open, sent or accepted quotation of a deal', async () => {
    await seed();
    const usual = { total: 5, createdAt: NOW };
    const office = { ...usual, dealId: (await dealOf('Green Valley Office')).id, number: 9 };
    expect(await problemOf(db.insert(quotations).values(office))).toBe('quotations_one_open');
    const hasan = { ...usual, dealId: (await dealOf('Mr Hasan')).id, ...sent };
    const again = db.insert(quotations).values({ ...hasan, number: 9 });
    expect(await problemOf(again)).toBe('quotations_one_sent');
    const twice = db
      .insert(quotations)
      .values({ ...hasan, status: 'DRAFT', number: 1, sentAt: null, validUntil: null });
    expect(await problemOf(twice)).toBe('quotations_number');
    const tania = { ...usual, dealId: (await dealOf('Tania Rahman')).id, number: 9 };
    const accepted = { ...tania, ...sent, status: 'ACCEPTED' as const, closedAt: NOW };
    expect(await problemOf(db.insert(quotations).values(accepted))).toBe('quotations_one_accepted');
  });

  test('a Won deal without a quotation, and a Lost one without a reason', async () => {
    await seed();
    const { id } = await dealOf('Mr Hasan');
    const set = (values: object) => db.update(deals).set(values).where(eq(deals.id, id));
    expect(await problemOf(set({ stage: 'WON', closedAt: NOW }))).toBe('deals_won');
    expect(await problemOf(set({ stage: 'LOST', closedAt: NOW }))).toBe('deals_lost');
    expect(await problemOf(set({ stage: 'LOST', lostReason: 'x' }))).toBe('deals_closed');
    expect(await problemOf(set({ expectedAmount: 0 }))).toBe('deals_expected_amount');
  });

  test('a product twice in a quotation, and a quantity of 0', async () => {
    await seed();
    const [line] = await db.select().from(quotationLines);
    const again = { ...line!, position: 9 };
    expect(await problemOf(db.insert(quotationLines).values(again))).toBe(
      'quotation_lines_product_once',
    );
    const { id: productId } = (
      await db.select().from(products).where(eq(products.name, 'Small sofa'))
    )[0]!;
    const none = { ...again, productId, quantity: 0 };
    expect(await problemOf(db.insert(quotationLines).values(none))).toBe(
      'quotation_lines_quantity',
    );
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
