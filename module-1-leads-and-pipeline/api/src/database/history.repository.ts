import { Injectable } from '@nestjs/common';
import { asc, eq } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { Database, type Db } from './database.js';
import { historyEntries, users } from './schema.js';

export type NewHistoryEntry = typeof historyEntries.$inferInsert;

const giver = alias(users, 'giver');
const receiver = alias(users, 'receiver');

/** Entries are only added and read; there is no way to change or delete one (SR-23). */
@Injectable()
export class HistoryRepository {
  constructor(private readonly database: Database) {}

  async insert(tx: Db, entry: NewHistoryEntry): Promise<void> {
    await tx.insert(historyEntries).values(entry);
  }

  listByLead(leadId: string) {
    return this.database.db
      .select({
        id: historyEntries.id,
        kind: historyEntries.kind,
        happenedAt: historyEntries.happenedAt,
        actor: { id: users.id, name: users.name },
        fromStep: historyEntries.fromStep,
        toStep: historyEntries.toStep,
        lostReason: historyEntries.lostReason,
        lostReasonText: historyEntries.lostReasonText,
        fromSalesperson: { id: giver.id, name: giver.name },
        toSalesperson: { id: receiver.id, name: receiver.name },
      })
      .from(historyEntries)
      .innerJoin(users, eq(users.id, historyEntries.actorId))
      .leftJoin(giver, eq(giver.id, historyEntries.fromSalespersonId))
      .leftJoin(receiver, eq(receiver.id, historyEntries.toSalespersonId))
      .where(eq(historyEntries.leadId, leadId))
      .orderBy(asc(historyEntries.happenedAt), asc(historyEntries.id));
  }
}

export type HistoryRow = Awaited<ReturnType<HistoryRepository['listByLead']>>[number];
