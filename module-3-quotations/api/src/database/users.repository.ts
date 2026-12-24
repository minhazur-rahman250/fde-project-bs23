import { Injectable } from '@nestjs/common';
import { and, eq, lt } from 'drizzle-orm';
import type { Caller } from '../domain/types.js';
import { Database, type Db } from './database.js';
import { users } from './schema.js';

export type UserRow = typeof users.$inferSelect;
export type UserChanges = Partial<Omit<typeof users.$inferInsert, 'id'>>;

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
}

export const toCaller = (user: UserRow, sessionId: string): Caller => ({
  id: user.id,
  name: user.name,
  role: user.role,
  twoStepOn: user.twoStepOn,
  sessionId,
});
