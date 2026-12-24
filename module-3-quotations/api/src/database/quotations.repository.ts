import { Injectable } from '@nestjs/common';
import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import { offsetOf, type Paging } from '../common/paging.js';
import type { Caller, Person } from '../domain/types.js';
import { Database, type Db } from './database.js';
import { deals, quotationLines, quotations, users } from './schema.js';
import { visibleTo } from './visible.js';

export type QuotationRow = typeof quotations.$inferSelect;
export type QuotationChanges = Partial<
  Omit<typeof quotations.$inferInsert, 'id' | 'dealId' | 'version'>
>;

export interface Line {
  productId: string;
  name: string;
  price: number;
  quantity: number;
}

export type QuotationWithLines = Omit<QuotationRow, 'approvedBy'> & {
  approvedBy: Person | null;
  lines: Line[];
};

const line = {
  productId: quotationLines.productId,
  name: quotationLines.name,
  price: quotationLines.price,
  quantity: quotationLines.quantity,
};

@Injectable()
export class QuotationsRepository {
  constructor(private readonly database: Database) {}

  async insert(tx: Db, values: typeof quotations.$inferInsert): Promise<string> {
    const [saved] = await tx.insert(quotations).values(values).returning({ id: quotations.id });
    return saved!.id;
  }

  async findVisible(caller: Caller, id: string): Promise<QuotationRow | undefined> {
    const [found] = await this.database.db
      .select({ quotation: quotations })
      .from(quotations)
      .innerJoin(deals, eq(deals.id, quotations.dealId))
      .where(and(eq(quotations.id, id), visibleTo(caller)));
    return found?.quotation;
  }

  /** Every version of a deal, the latest first. The deal has been found for the caller already. */
  async ofDeal(dealId: string, db: Db = this.database.db): Promise<QuotationWithLines[]> {
    const rows = await db
      .select({ quotation: quotations, approvedBy: { id: users.id, name: users.name } })
      .from(quotations)
      .leftJoin(users, eq(users.id, quotations.approvedBy))
      .where(eq(quotations.dealId, dealId))
      .orderBy(desc(quotations.number));
    const lines = await db
      .select({ quotationId: quotationLines.quotationId, ...line })
      .from(quotationLines)
      .innerJoin(quotations, eq(quotations.id, quotationLines.quotationId))
      .where(eq(quotations.dealId, dealId))
      .orderBy(asc(quotationLines.position));
    return rows.map(({ quotation, approvedBy }) => ({
      ...quotation,
      approvedBy,
      lines: lines
        .filter(({ quotationId }) => quotationId === quotation.id)
        .map(({ productId, name, price, quantity }) => ({ productId, name, price, quantity })),
    }));
  }

  /** The latest version of each of these deals. */
  latestOf(dealIds: string[]) {
    return this.database.db
      .selectDistinctOn([quotations.dealId], {
        dealId: quotations.dealId,
        number: quotations.number,
        status: quotations.status,
        total: quotations.total,
        validUntil: quotations.validUntil,
      })
      .from(quotations)
      .where(inArray(quotations.dealId, dealIds))
      .orderBy(quotations.dealId, desc(quotations.number));
  }

  async addLines(tx: Db, quotationId: string, lines: Line[]): Promise<void> {
    const rows = lines.map((one, index) => ({ ...one, quotationId, position: index + 1 }));
    await tx.insert(quotationLines).values(rows);
  }

  /** Gives a draft other lines, and raises its version by one. */
  async replaceLines(tx: Db, id: string, lines: Line[], changes: QuotationChanges): Promise<void> {
    await tx.delete(quotationLines).where(eq(quotationLines.quotationId, id));
    await this.addLines(tx, id, lines);
    await tx
      .update(quotations)
      .set({ ...changes, version: sql`${quotations.version} + 1` })
      .where(eq(quotations.id, id));
  }

  async update(tx: Db, id: string, changes: QuotationChanges): Promise<void> {
    await tx.update(quotations).set(changes).where(eq(quotations.id, id));
  }

  /** The quotations that wait for the director, oldest first. */
  async waiting(paging: Paging) {
    const isWaiting = eq(quotations.status, 'WAITING');
    const [total, items] = await Promise.all([
      this.database.db.$count(quotations, isWaiting),
      this.database.db
        .select({
          id: quotations.id,
          number: quotations.number,
          total: quotations.total,
          askedAt: quotations.askedAt,
          deal: { id: deals.id, customer: deals.customer },
          salesperson: { id: users.id, name: users.name },
        })
        .from(quotations)
        .innerJoin(deals, eq(deals.id, quotations.dealId))
        .innerJoin(users, eq(users.id, deals.salespersonId))
        .where(isWaiting)
        .orderBy(asc(quotations.askedAt), asc(quotations.id))
        .limit(paging.pageSize)
        .offset(offsetOf(paging)),
    ]);
    // A check in the table keeps the moment of asking with every waiting quotation.
    return { total, items: items.map((item) => ({ ...item, askedAt: item.askedAt! })) };
  }
}
