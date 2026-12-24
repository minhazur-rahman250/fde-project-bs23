import { Injectable } from '@nestjs/common';
import { and, count, desc, eq, gte, like, lt, or, sql, sum, type SQL } from 'drizzle-orm';
import { offsetOf, type Paging } from '../common/paging.js';
import { monthBounds } from '../domain/dhaka.js';
import { toPhoneSearch } from '../domain/phone.js';
import type { Caller, Person, Stage } from '../domain/types.js';
import { Database, type Db } from './database.js';
import { deals, quotations, users } from './schema.js';
import { has } from './text-search.js';
import { visibleTo } from './visible.js';

export interface DealRow {
  id: string;
  customer: string;
  phone: string;
  note: string;
  expectedAmount: number;
  salesperson: Person;
  stage: Stage;
  lostReason: string | null;
  /** The total of the accepted quotation. */
  wonAmount: number | null;
  closedAt: Date | null;
  version: number;
  createdAt: Date;
}

export interface DealFilter extends Paging {
  text?: string | undefined;
  stage?: Stage | undefined;
  /** Only deals won in this Dhaka month. */
  wonIn?: string | undefined;
}

export type DealChanges = Partial<Omit<typeof deals.$inferInsert, 'id' | 'version' | 'createdAt'>>;
export type StageCounts = Record<Stage, number>;

const deal = {
  id: deals.id,
  customer: deals.customer,
  phone: deals.phone,
  note: deals.note,
  expectedAmount: deals.expectedAmount,
  salesperson: { id: users.id, name: users.name },
  stage: deals.stage,
  lostReason: deals.lostReason,
  wonAmount: quotations.total,
  closedAt: deals.closedAt,
  version: deals.version,
  createdAt: deals.createdAt,
};

function matches(text: string): SQL | undefined {
  const digits = toPhoneSearch(text);
  return or(has(deals.customer, text), digits ? like(deals.phone, `%${digits}%`) : undefined);
}

const wonWithin = (month: string): SQL | undefined => {
  const { start, next } = monthBounds(month);
  return and(eq(deals.stage, 'WON'), gte(deals.closedAt, start), lt(deals.closedAt, next));
};

@Injectable()
export class DealsRepository {
  constructor(private readonly database: Database) {}

  async insert(tx: Db, values: typeof deals.$inferInsert): Promise<string> {
    const [saved] = await tx.insert(deals).values(values).returning({ id: deals.id });
    return saved!.id;
  }

  async findVisible(caller: Caller, id: string, db: Db = this.database.db) {
    const [found] = await this.select(db).where(and(eq(deals.id, id), visibleTo(caller)));
    return found;
  }

  /** Holds a deal, so that other changes to it and its quotations wait (SR-35), and reads it. */
  async lockVisible(tx: Db, caller: Caller, id: string): Promise<DealRow | undefined> {
    await tx.select({ id: deals.id }).from(deals).where(eq(deals.id, id)).for('update');
    return this.findVisible(caller, id, tx);
  }

  /** One page, newest first, with the count of every stage of the same search. */
  async search(caller: Caller, filter: DealFilter) {
    const { text, stage, wonIn } = filter;
    const isFound = and(
      visibleTo(caller),
      text ? matches(text) : undefined,
      wonIn ? wonWithin(wonIn) : undefined,
    );
    const [found, items] = await Promise.all([
      this.database.db
        .select({ stage: deals.stage, count: count() })
        .from(deals)
        .where(isFound)
        .groupBy(deals.stage),
      this.select()
        .where(and(isFound, stage ? eq(deals.stage, stage) : undefined))
        .orderBy(desc(deals.createdAt), desc(deals.id))
        .limit(filter.pageSize)
        .offset(offsetOf(filter)),
    ]);
    const counts: StageCounts = { NEW: 0, QUOTED: 0, WON: 0, LOST: 0 };
    for (const row of found) counts[row.stage] = row.count;
    return { items, counts };
  }

  async update(tx: Db, id: string, changes: DealChanges): Promise<void> {
    await tx.update(deals).set(changes).where(eq(deals.id, id));
  }

  /** Saves a correction and raises the version by one. */
  async correct(tx: Db, id: string, changes: DealChanges): Promise<void> {
    await tx
      .update(deals)
      .set({ ...changes, version: sql`${deals.version} + 1` })
      .where(eq(deals.id, id));
  }

  /** What was sold in a Dhaka month, and what became of the quotations sent in it (BR-14). */
  async numbers(month: string) {
    const { start, next } = monthBounds(month);
    const isAccepted = eq(quotations.status, 'ACCEPTED');
    const [[won], [sent]] = await Promise.all([
      this.database.db
        .select({ won: count(), total: sum(quotations.total).mapWith(Number) })
        .from(deals)
        .innerJoin(quotations, eq(quotations.id, deals.acceptedQuotationId))
        .where(wonWithin(month)),
      this.database.db
        .select({
          sent: count(),
          accepted: sql<number>`count(*) filter (where ${isAccepted})`.mapWith(Number),
        })
        .from(quotations)
        .where(and(gte(quotations.sentAt, start), lt(quotations.sentAt, next))),
    ]);
    return { won: won!.won, total: won!.total ?? 0, ...sent! };
  }

  private select(db: Db = this.database.db) {
    return db
      .select(deal)
      .from(deals)
      .innerJoin(users, eq(users.id, deals.salespersonId))
      .leftJoin(quotations, eq(quotations.id, deals.acceptedQuotationId))
      .$dynamic();
  }
}
