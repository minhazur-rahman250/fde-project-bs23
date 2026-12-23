import { Injectable } from '@nestjs/common';
import { eq, sql } from 'drizzle-orm';
import { Database, type Db } from './database.js';
import { users } from './schema.js';

/** Runs writes in one transaction that waits at most 5 seconds for a lock (BAL-6, BAL-7). */
@Injectable()
export class TransactionRunner {
  constructor(private readonly database: Database) {}

  run<T>(work: (tx: Db) => Promise<T>): Promise<T> {
    return this.database.db.transaction(async (tx) => {
      await tx.execute(sql`set local lock_timeout = '5s'`);
      return work(tx);
    });
  }

  /** Locks one person first, so two actions on their leave always run one after the other. */
  forRequester<T>(userId: number, work: (tx: Db) => Promise<T>): Promise<T> {
    return this.run(async (tx) => {
      await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for('update');
      return work(tx);
    });
  }
}
