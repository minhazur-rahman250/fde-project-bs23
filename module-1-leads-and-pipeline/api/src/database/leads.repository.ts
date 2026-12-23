import { Injectable } from '@nestjs/common';
import { and, count, desc, eq, inArray, like, lt, or, sql, sum, type SQL } from 'drizzle-orm';
import { toPhoneSearch } from '../domain/phone.js';
import type { StepTotal } from '../domain/step-numbers.js';
import type { Caller, LostReason, Source, Step } from '../domain/types.js';
import { Database, type Db } from './database.js';
import { leads, users } from './schema.js';
import type { Person } from './users.repository.js';

export interface LeadRow {
  id: string;
  name: string;
  phone: string;
  source: Source;
  note: string | null;
  amount: number;
  step: Step;
  lostReason: LostReason | null;
  lostReasonText: string | null;
  salesperson: Person;
  version: number;
  cameInAt: Date;
  lastTouchedAt: Date;
}

export interface LeadFilter {
  text?: string | undefined;
  step?: Step | undefined;
  /** Only open leads last touched before this moment. */
  touchedBefore?: Date | undefined;
  salespersonId?: string | undefined;
  page: number;
  pageSize: number;
}

export type LeadChanges = Partial<Omit<typeof leads.$inferInsert, 'id' | 'version' | 'cameInAt'>>;

const OPEN_STEPS: Step[] = ['NEW', 'PROPOSAL_SENT'];

const lead = {
  id: leads.id,
  name: leads.name,
  phone: leads.phone,
  source: leads.source,
  note: leads.note,
  amount: leads.amountTaka,
  step: leads.step,
  lostReason: leads.lostReason,
  lostReasonText: leads.lostReasonText,
  salesperson: { id: users.id, name: users.name },
  version: leads.version,
  cameInAt: leads.cameInAt,
  lastTouchedAt: leads.lastTouchedAt,
};

/** The one place that says which leads a caller may read (SR-04). */
const visibleTo = (caller: Caller): SQL | undefined =>
  caller.role === 'OWNER' ? undefined : eq(leads.salespersonId, caller.id);

const containing = (text: string): string => `%${text.replace(/[\\%_]/g, '\\$&')}%`;

/** Part of a name, whatever its capitals or Unicode form, or part of a phone. */
function matches(text: string): SQL | undefined {
  // PostgreSQL text never holds this character, so nothing can match it.
  if (text.includes('\0')) return sql`false`;
  const digits = toPhoneSearch(text);
  return or(
    sql`normalize(${leads.name}, NFC) ilike ${containing(text.normalize('NFC'))}`,
    digits ? like(leads.phone, containing(digits)) : undefined,
  );
}

@Injectable()
export class LeadsRepository {
  constructor(private readonly database: Database) {}

  /** The unique phone is settled by the database, so two saves at once cannot both succeed. */
  async insert(values: typeof leads.$inferInsert): Promise<string> {
    const [saved] = await this.database.db.insert(leads).values(values).returning({ id: leads.id });
    return saved!.id;
  }

  async findVisible(caller: Caller, id: string, db = this.database.db) {
    const [found] = await this.select(db).where(and(eq(leads.id, id), visibleTo(caller)));
    return found;
  }

  /** Reads a lead and holds it, so that other changes wait until the transaction ends. */
  async lockVisible(tx: Db, caller: Caller, id: string): Promise<LeadRow | undefined> {
    const [found] = await this.select(tx)
      .where(and(eq(leads.id, id), visibleTo(caller)))
      .for('update', { of: leads });
    return found;
  }

  /** Only for telling the owner which lead has a phone. */
  async findByPhone(owner: Caller, phone: string): Promise<LeadRow | undefined> {
    const [found] = await this.select().where(and(eq(leads.phone, phone), visibleTo(owner)));
    return found;
  }

  async search(caller: Caller, filter: LeadFilter): Promise<{ items: LeadRow[]; total: number }> {
    const { text, step, touchedBefore, salespersonId, page, pageSize } = filter;
    const where = and(
      visibleTo(caller),
      text ? matches(text) : undefined,
      step && eq(leads.step, step),
      touchedBefore && and(inArray(leads.step, OPEN_STEPS), lt(leads.lastTouchedAt, touchedBefore)),
      salespersonId ? eq(leads.salespersonId, salespersonId) : undefined,
    );
    const [[found], items] = await Promise.all([
      this.database.db.select({ total: count() }).from(leads).where(where),
      this.select()
        .where(where)
        .orderBy(desc(leads.cameInAt), desc(leads.id))
        .limit(pageSize)
        .offset((page - 1) * pageSize),
    ]);
    return { items, total: found!.total };
  }

  totalsByStep(caller: Caller): Promise<StepTotal[]> {
    return this.database.db
      .select({ step: leads.step, count: count(), total: sum(leads.amountTaka).mapWith(Number) })
      .from(leads)
      .where(visibleTo(caller))
      .groupBy(leads.step);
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
