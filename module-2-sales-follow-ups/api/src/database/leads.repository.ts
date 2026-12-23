import { Injectable } from '@nestjs/common';
import { and, count, desc, eq, like, or, sql, type SQL } from 'drizzle-orm';
import { offsetOf, type Paging } from '../common/paging.js';
import { toPhoneSearch } from '../domain/phone.js';
import type { Caller, Person } from '../domain/types.js';
import { Database, type Db } from './database.js';
import { calls, leads, users } from './schema.js';
import { nameHas, visibleTo } from './visible.js';

export interface LeadRow {
  id: string;
  name: string;
  phone: string;
  note: string;
  salesperson: Person;
  version: number;
  createdAt: Date;
  nextCallAt: Date | null;
}

export interface LeadFilter extends Paging {
  text?: string | undefined;
  salespersonId?: string | undefined;
}

export type LeadChanges = Partial<Omit<typeof leads.$inferInsert, 'id' | 'version' | 'createdAt'>>;

const nextCallAt = sql<Date | null>`(select min(${calls.dueAt}) from ${calls}
  where ${calls.leadId} = ${leads.id} and ${calls.state} = 'PLANNED')`.mapWith(calls.dueAt);

const lead = {
  id: leads.id,
  name: leads.name,
  phone: leads.phone,
  note: leads.note,
  salesperson: { id: users.id, name: users.name },
  version: leads.version,
  createdAt: leads.createdAt,
  nextCallAt,
};

function matches(text: string): SQL | undefined {
  // PostgreSQL text never holds this character, so nothing can match it.
  if (text.includes('\0')) return sql`false`;
  const digits = toPhoneSearch(text);
  return or(nameHas(text), digits ? like(leads.phone, `%${digits}%`) : undefined);
}

@Injectable()
export class LeadsRepository {
  constructor(private readonly database: Database) {}

  async insert(tx: Db, values: typeof leads.$inferInsert): Promise<string> {
    const [saved] = await tx.insert(leads).values(values).returning({ id: leads.id });
    return saved!.id;
  }

  async findVisible(caller: Caller, id: string, db = this.database.db) {
    const [found] = await this.select(db).where(and(eq(leads.id, id), visibleTo(caller)));
    return found;
  }

  /** Reads a lead and holds it, so that other changes to it and its calls wait. */
  async lockVisible(tx: Db, caller: Caller, id: string): Promise<LeadRow | undefined> {
    const [found] = await this.select(tx)
      .where(and(eq(leads.id, id), visibleTo(caller)))
      .for('update', { of: leads });
    return found;
  }

  async search(caller: Caller, filter: LeadFilter): Promise<{ items: LeadRow[]; total: number }> {
    const { text, salespersonId } = filter;
    const where = and(
      visibleTo(caller),
      text ? matches(text) : undefined,
      salespersonId ? eq(leads.salespersonId, salespersonId) : undefined,
    );
    const [[found], items] = await Promise.all([
      this.database.db.select({ total: count() }).from(leads).where(where),
      this.select()
        .where(where)
        .orderBy(desc(leads.createdAt), desc(leads.id))
        .limit(filter.pageSize)
        .offset(offsetOf(filter)),
    ]);
    return { items, total: found!.total };
  }

  /** Saves the changes and raises the version by one. */
  async update(tx: Db, id: string, changes: LeadChanges): Promise<void> {
    await tx
      .update(leads)
      .set({ ...changes, version: sql`${leads.version} + 1` })
      .where(eq(leads.id, id));
  }

  private select(db: Db = this.database.db) {
    return db
      .select(lead)
      .from(leads)
      .innerJoin(users, eq(users.id, leads.salespersonId))
      .$dynamic();
  }
}
