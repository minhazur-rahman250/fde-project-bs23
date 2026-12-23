import { Injectable } from '@nestjs/common';
import { asc, count, eq } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { offsetOf, type Paging } from '../common/paging.js';
import { Database, type Db } from './database.js';
import { historyEntries, users } from './schema.js';

export type NewHistoryEntry = typeof historyEntries.$inferInsert;

const giver = alias(users, 'giver');
const receiver = alias(users, 'receiver');

/** Entries are only added and read; there is no way to change or delete one (SR-36). */
@Injectable()
export class HistoryRepository {
  constructor(private readonly database: Database) {}

  async insert(tx: Db, entry: NewHistoryEntry): Promise<void> {
    await tx.insert(historyEntries).values(entry);
  }

  async ofLead(leadId: string, paging: Paging) {
    const where = eq(historyEntries.leadId, leadId);
    const [[found], items] = await Promise.all([
      this.database.db.select({ total: count() }).from(historyEntries).where(where),
      this.database.db
        .select({
          id: historyEntries.id,
          kind: historyEntries.kind,
          happenedAt: historyEntries.happenedAt,
          actor: { id: users.id, name: users.name },
          callKind: historyEntries.callKind,
          dueAt: historyEntries.dueAt,
          oldDueAt: historyEntries.oldDueAt,
          words: historyEntries.words,
          changes: historyEntries.changes,
          from: { id: giver.id, name: giver.name },
          to: { id: receiver.id, name: receiver.name },
        })
        .from(historyEntries)
        .innerJoin(users, eq(users.id, historyEntries.actorId))
        .leftJoin(giver, eq(giver.id, historyEntries.fromSalespersonId))
        .leftJoin(receiver, eq(receiver.id, historyEntries.toSalespersonId))
        .where(where)
        .orderBy(asc(historyEntries.id))
        .limit(paging.pageSize)
        .offset(offsetOf(paging)),
    ]);
    return { items, total: found!.total };
  }
}
