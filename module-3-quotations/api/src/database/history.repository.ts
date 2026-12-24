import { Injectable } from '@nestjs/common';
import { and, asc, count, eq, isNotNull, lt, or, sql } from 'drizzle-orm';
import { unionAll } from 'drizzle-orm/pg-core';
import { offsetOf, type Paging } from '../common/paging.js';
import type { FieldChange, HistoryKind } from '../domain/types.js';
import { Database, type Db } from './database.js';
import { historyEntries, quotations, users } from './schema.js';

export type NewHistoryEntry = typeof historyEntries.$inferInsert;

/** Entries are only added and read; there is no way to change or delete one (SR-39). */
@Injectable()
export class HistoryRepository {
  constructor(private readonly database: Database) {}

  async insert(tx: Db, entries: NewHistoryEntry[]): Promise<void> {
    await tx.insert(historyEntries).values(entries);
  }

  /** Oldest first. An expiry is added at its last moment, because time does it and no person. */
  async ofDeal(dealId: string, now: Date, paging: Paging) {
    const story = this.story(dealId, now);
    const [[found], items] = await Promise.all([
      this.database.db.select({ total: count() }).from(story),
      this.database.db
        .select({
          kind: story.kind,
          happenedAt: story.happenedAt,
          actor: { id: users.id, name: users.name },
          quotation: { id: quotations.id, number: quotations.number },
          amount: story.amount,
          words: story.words,
          changes: story.changes,
        })
        .from(story)
        .leftJoin(users, eq(users.id, story.actorId))
        .leftJoin(quotations, eq(quotations.id, story.quotationId))
        .orderBy(asc(story.happenedAt), asc(story.order))
        .limit(paging.pageSize)
        .offset(offsetOf(paging)),
    ]);
    return { items, total: found!.total };
  }

  private story(dealId: string, now: Date) {
    const { db } = this.database;
    const saved = db
      .select({
        order: sql<number | null>`${historyEntries.id}`.as('order'),
        kind: sql<HistoryKind>`${historyEntries.kind}`.as('kind'),
        happenedAt: historyEntries.happenedAt,
        actorId: sql<string | null>`${historyEntries.actorId}`.as('actor_id'),
        quotationId: historyEntries.quotationId,
        amount: historyEntries.amount,
        words: historyEntries.words,
        changes: historyEntries.changes,
      })
      .from(historyEntries)
      .where(eq(historyEntries.dealId, dealId));
    const isExpired = or(
      eq(quotations.status, 'EXPIRED'),
      and(eq(quotations.status, 'SENT'), lt(quotations.validUntil, now)),
    );
    const expired = db
      .select({
        order: sql<number | null>`null::bigint`.as('order'),
        kind: sql<HistoryKind>`'EXPIRED'`.as('kind'),
        happenedAt: sql<Date>`${quotations.validUntil}`.mapWith(historyEntries.happenedAt),
        actorId: sql<string | null>`null::uuid`.as('actor_id'),
        quotationId: sql<string | null>`${quotations.id}`.as('quotation_id'),
        amount: sql<number | null>`${quotations.total}`.as('amount'),
        words: sql<string | null>`null::text`.as('words'),
        changes: sql<FieldChange[] | null>`null::jsonb`.as('changes'),
      })
      .from(quotations)
      .where(and(eq(quotations.dealId, dealId), isExpired, isNotNull(quotations.validUntil)));
    return unionAll(saved, expired).as('story');
  }
}
