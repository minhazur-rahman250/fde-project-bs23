import { Injectable } from '@nestjs/common';
import { and, asc, count, eq, lt } from 'drizzle-orm';
import type { Caller } from '../domain/types.js';
import { Database, type Db } from './database.js';
import { calls, users } from './schema.js';

export type UserRow = typeof users.$inferSelect;
export type UserChanges = Partial<Omit<typeof users.$inferInsert, 'id'>>;

const isPlanned = and(eq(calls.salespersonId, users.id), eq(calls.state, 'PLANNED'));

@Injectable()
export class UsersRepository {
  constructor(private readonly database: Database) {}

  async findByEmail(email: string): Promise<UserRow | undefined> {
    const [found] = await this.database.db.select().from(users).where(eq(users.email, email));
    return found;
  }

  async findById(id: string): Promise<UserRow | undefined> {
    const [found] = await this.database.db.select().from(users).where(eq(users.id, id));
    return found;
  }

  /**
   * Whether this is an active salesperson. Holds the row, so that a deactivation at the same
   * moment waits, or is seen.
   */
  async holdActiveSalesperson(tx: Db, id: string): Promise<boolean> {
    const [found] = await tx
      .select({ active: users.active })
      .from(users)
      .where(and(eq(users.id, id), eq(users.role, 'SALESPERSON')))
      .for('share');
    return found?.active === true;
  }

  async lockSalesperson(tx: Db, id: string): Promise<boolean> {
    const found = await tx
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.id, id), eq(users.role, 'SALESPERSON')))
      .for('update');
    return found.length > 0;
  }

  async insert(values: typeof users.$inferInsert): Promise<string> {
    const [saved] = await this.database.db.insert(users).values(values).returning({ id: users.id });
    return saved!.id;
  }

  async update(id: string, changes: UserChanges, db: Db = this.database.db): Promise<void> {
    await db.update(users).set(changes).where(eq(users.id, id));
  }

  /** Takes a code's 30 seconds; false when that code, or a newer one, was used already. */
  async useCode(id: string, step: number): Promise<boolean> {
    const used = await this.database.db
      .update(users)
      .set({ twoStepLast: step })
      .where(and(eq(users.id, id), lt(users.twoStepLast, step)))
      .returning({ id: users.id });
    return used.length > 0;
  }

  countPlannedCalls(tx: Db, id: string): Promise<number> {
    return tx.$count(calls, and(eq(calls.salespersonId, id), eq(calls.state, 'PLANNED')));
  }

  listSalespeople() {
    return this.database.db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        active: users.active,
        plannedCalls: count(calls.id),
      })
      .from(users)
      .leftJoin(calls, isPlanned)
      .where(eq(users.role, 'SALESPERSON'))
      .groupBy(users.id)
      .orderBy(asc(users.name), asc(users.id));
  }
}

export const toCaller = (user: UserRow, sessionId: string): Caller => ({
  id: user.id,
  name: user.name,
  role: user.role,
  twoStepOn: user.twoStepOn,
  sessionId,
});
