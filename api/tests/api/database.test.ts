import { afterAll, beforeAll, describe, expect, test } from '@jest/globals';
import { count, eq, sql } from 'drizzle-orm';
import { openDatabase, type Database } from '../../src/database/database.js';
import { decisions, leaveRequests, teams, users } from '../../src/database/schema.js';
import { seed } from '../../src/database/seed.js';
import { TransactionRunner } from '../../src/database/transaction-runner.js';
import { isWorkingDay } from '../../src/domain/dates.js';
import { FixedClock } from '../../src/platform/clock.js';
import { databaseError } from '../../src/platform/errors.js';

let database: Database;
const options = {
  clock: new FixedClock('2026-12-22'),
  password: 'Leave#2027' as string | undefined,
  hash: (password: string) => Promise.resolve(`hash of ${password.length}`),
};
beforeAll(async () => {
  database = await openDatabase('pglite://memory');
  await database.migrate();
});
afterAll(() => database.close());

const people = async () => (await database.db.select({ n: count() }).from(users))[0]!.n;

describe('seed data', () => {
  test('needs a password, and saves nothing without one', async () => {
    await expect(seed(database, { ...options, password: undefined })).rejects.toThrow(
      'SEED_USER_PASSWORD',
    );
    expect(await people()).toBe(0);
  });

  test('saves nothing when it fails half way', async () => {
    const clock = new FixedClock('2026-12-22');
    let calls = 0;
    clock.now = () => {
      if (++calls > 1) throw new Error('stop');
      return new Date('2026-12-22T04:00:00Z');
    };
    await expect(seed(database, { ...options, clock })).rejects.toThrow('stop');
    expect(await people()).toBe(0);
  });

  test('loads the invented people and requests once', async () => {
    expect(await seed(database, options)).toBe(true);
    expect(await seed(database, options)).toBe(false);
    expect(await people()).toBe(7);
    const saved = await database.db.select().from(leaveRequests);
    expect(saved.map((request) => request.status).sort()).toEqual([
      'approved',
      'pending',
      'pending',
      'rejected',
    ]);
    for (const { startDate, endDate } of saved) {
      expect(startDate > '2026-12-22').toBe(true);
      expect(isWorkingDay(startDate) && isWorkingDay(endDate)).toBe(true);
    }
    expect(await database.db.select().from(decisions)).toHaveLength(2);
  });

  test('puts each line manager in the team they lead', async () => {
    const rows = await database.db
      .select({ team: teams.id, own: users.teamId })
      .from(teams)
      .innerJoin(users, eq(users.id, teams.managerUserId));
    expect(rows).toHaveLength(2);
    for (const row of rows) expect(row.own).toBe(row.team);
  });
});

describe('the database itself', () => {
  test('applies migrations again without a change', async () => {
    await database.migrate();
    expect(await people()).toBe(7);
  });

  test.each([
    ['an unknown status', sql`update leave_requests set status = 'open'`, '23514'],
    ['a balance above 366 days', sql`update entitlements set yearly_days = 367`, '23514'],
    [
      'an employee with no team',
      sql`update users set team_id = null where role = 'employee'`,
      '23514',
    ],
    ['a rejection with no comment', sql`update decisions set comment = null`, '23514'],
    ['a shared email', sql`update users set email = 'one@acme.test'`, '23505'],
    [
      'a team with no real manager',
      sql`update teams set manager_user_id = 99 where id = (select min(id) from teams)`,
      '23503',
    ],
  ])('refuses %s', async (_, statement, code) => {
    const error: unknown = await database.db.execute(statement).then(
      () => null,
      (failure: unknown) => failure,
    );
    expect(databaseError(error)?.code).toBe(code);
  });

  test('undoes the whole transaction when its work fails', async () => {
    const runner = new TransactionRunner(database);
    const work = runner.forRequester(1, async (tx) => {
      await tx.update(users).set({ name: 'Changed' });
      throw new Error('stop');
    });
    await expect(work).rejects.toThrow('stop');
    const changed = await database.db.select().from(users).where(eq(users.name, 'Changed'));
    expect(changed).toEqual([]);
  });
});
