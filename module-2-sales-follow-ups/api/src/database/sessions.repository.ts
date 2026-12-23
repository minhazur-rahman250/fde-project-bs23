import { Injectable } from '@nestjs/common';
import { and, eq, gt, isNull, ne } from 'drizzle-orm';
import type { Caller } from '../domain/types.js';
import { Database, type Db } from './database.js';
import { sessions, users } from './schema.js';
import { toCaller } from './users.repository.js';

@Injectable()
export class SessionsRepository {
  constructor(private readonly database: Database) {}

  async insert(values: typeof sessions.$inferInsert): Promise<string> {
    const [saved] = await this.database.db
      .insert(sessions)
      .values(values)
      .returning({ id: sessions.id });
    return saved!.id;
  }

  /** The user of a session that has not ended, if the account is still active. */
  async findCaller(id: string, now: Date): Promise<Caller | undefined> {
    const [found] = await this.database.db
      .select({ user: users })
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .where(
        and(
          eq(sessions.id, id),
          isNull(sessions.endedAt),
          gt(sessions.expiresAt, now),
          eq(users.active, true),
        ),
      );
    return found && toCaller(found.user, id);
  }

  async end(id: string, now: Date): Promise<void> {
    await this.database.db.update(sessions).set({ endedAt: now }).where(eq(sessions.id, id));
  }

  /** Ends every session of a user, except one that may go on. */
  async endAll(tx: Db, userId: string, now: Date, except?: string): Promise<void> {
    await tx
      .update(sessions)
      .set({ endedAt: now })
      .where(
        and(
          eq(sessions.userId, userId),
          isNull(sessions.endedAt),
          except ? ne(sessions.id, except) : undefined,
        ),
      );
  }
}
