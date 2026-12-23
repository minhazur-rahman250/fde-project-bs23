import { Injectable } from '@nestjs/common';
import { and, asc, count, desc, eq, gte, lt, or, sql, type SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { Clash } from '../common/errors.js';
import { offsetOf, type Paging } from '../common/paging.js';
import { startOfDay, startOfNextDay, startOfWeek } from '../domain/dhaka.js';
import type { Caller, CallKind, CallList, CallState, Person } from '../domain/types.js';
import { Database, type Db } from './database.js';
import { calls, leads, users } from './schema.js';
import { visibleTo } from './visible.js';

export interface CallRow {
  id: string;
  lead: { id: string; name: string; phone: string };
  salesperson: Person;
  kind: CallKind;
  dueAt: Date;
  note: string;
  state: CallState;
  outcome: string | null;
  finishedAt: Date | null;
}

export interface CallFilter extends Paging {
  list: CallList;
  salespersonId?: string | undefined;
}

export type CallChanges = Partial<Omit<typeof calls.$inferInsert, 'id' | 'leadId'>>;
export type Counts = Record<CallList, number>;

const call = {
  id: calls.id,
  lead: { id: leads.id, name: leads.name, phone: leads.phone },
  salesperson: { id: users.id, name: users.name },
  kind: calls.kind,
  dueAt: calls.dueAt,
  note: calls.note,
  state: calls.state,
  outcome: calls.outcome,
  finishedAt: calls.finishedAt,
};

const isPlanned = eq(calls.state, 'PLANNED');

/** The same bounds as listOf in the domain rules, as conditions. */
const conditionsOf = (now: Date): Record<CallList, SQL> => ({
  OVERDUE: and(isPlanned, lt(calls.dueAt, startOfDay(now)))!,
  TODAY: and(isPlanned, gte(calls.dueAt, startOfDay(now)), lt(calls.dueAt, startOfNextDay(now)))!,
  UPCOMING: and(isPlanned, gte(calls.dueAt, startOfNextDay(now)))!,
  DONE_THIS_WEEK: and(eq(calls.state, 'DONE'), gte(calls.finishedAt, startOfWeek(now)))!,
});

const countWhere = (condition: SQL) =>
  sql<number>`count(${calls.id}) filter (where ${condition})`.mapWith(Number);

@Injectable()
export class CallsRepository {
  constructor(private readonly database: Database) {}

  async insert(tx: Db, values: typeof calls.$inferInsert): Promise<string> {
    const [saved] = await tx.insert(calls).values(values).returning({ id: calls.id });
    return saved!.id;
  }

  async findVisible(caller: Caller, id: string, db = this.database.db) {
    const [found] = await this.select(db).where(and(eq(calls.id, id), visibleTo(caller)));
    return found;
  }

  async update(tx: Db, id: string, changes: CallChanges): Promise<void> {
    await tx.update(calls).set(changes).where(eq(calls.id, id));
  }

  /** One list, with the counts of all four. */
  async search(caller: Caller, filter: CallFilter, now: Date) {
    const salespersonId = caller.role === 'MANAGER' ? filter.salespersonId : caller.id;
    const lists = conditionsOf(now);
    const isTheirs = and(
      visibleTo(caller),
      salespersonId ? eq(calls.salespersonId, salespersonId) : undefined,
    );
    const isDone = filter.list === 'DONE_THIS_WEEK';
    const [[counts], items] = await Promise.all([
      this.database.db
        .select({
          OVERDUE: countWhere(lists.OVERDUE),
          TODAY: countWhere(lists.TODAY),
          UPCOMING: countWhere(lists.UPCOMING),
          DONE_THIS_WEEK: countWhere(lists.DONE_THIS_WEEK),
        })
        .from(calls)
        .innerJoin(leads, eq(leads.id, calls.leadId))
        .where(and(isTheirs, or(isPlanned, lists.DONE_THIS_WEEK))),
      this.select()
        .where(and(isTheirs, lists[filter.list]))
        .orderBy(isDone ? desc(calls.finishedAt) : asc(calls.dueAt), asc(calls.id))
        .limit(filter.pageSize)
        .offset(offsetOf(filter)),
    ]);
    return { items, counts: counts as Counts };
  }

  /** Planned calls first, earliest first; then finished ones, latest first. */
  async ofLead(leadId: string, paging: Paging): Promise<{ items: CallRow[]; total: number }> {
    const where = eq(calls.leadId, leadId);
    const [[found], items] = await Promise.all([
      this.database.db.select({ total: count() }).from(calls).where(where),
      this.select()
        .where(where)
        .orderBy(
          desc(sql`${calls.state} = 'PLANNED'`),
          asc(sql`case when ${calls.state} = 'PLANNED' then ${calls.dueAt} end`),
          desc(calls.finishedAt),
          asc(calls.id),
        )
        .limit(paging.pageSize)
        .offset(offsetOf(paging)),
    ]);
    return { items, total: found!.total };
  }

  /** The lead whose planned call has this time, if there is one. */
  async holderOf(salespersonId: string, dueAt: Date): Promise<Clash | undefined> {
    const [found] = await this.database.db
      .select({ dueAt: calls.dueAt, lead: { id: leads.id, name: leads.name } })
      .from(calls)
      .innerJoin(leads, eq(leads.id, calls.leadId))
      .where(and(isPlanned, eq(calls.salespersonId, salespersonId), eq(calls.dueAt, dueAt)));
    return found;
  }

  /** The planned calls of a salesperson that have the time of a planned call of this lead. */
  clashes(leadId: string, salespersonId: string, db: Db = this.database.db): Promise<Clash[]> {
    const moving = alias(calls, 'moving');
    return db
      .select({ dueAt: calls.dueAt, lead: { id: leads.id, name: leads.name } })
      .from(calls)
      .innerJoin(leads, eq(leads.id, calls.leadId))
      .innerJoin(
        moving,
        and(eq(moving.dueAt, calls.dueAt), eq(moving.leadId, leadId), eq(moving.state, 'PLANNED')),
      )
      .where(and(isPlanned, eq(calls.salespersonId, salespersonId)))
      .orderBy(asc(calls.dueAt));
  }

  /** Planned calls follow their lead; finished ones stay with who did them (BR-07). */
  async giveTo(tx: Db, leadId: string, salespersonId: string): Promise<void> {
    await tx
      .update(calls)
      .set({ salespersonId })
      .where(and(eq(calls.leadId, leadId), isPlanned));
  }

  /** For each active salesperson, and for others who did a call this week. */
  numbers(now: Date) {
    const lists = conditionsOf(now);
    const done = countWhere(lists.DONE_THIS_WEEK);
    return this.database.db
      .select({
        salesperson: { id: users.id, name: users.name },
        overdue: countWhere(lists.OVERDUE),
        done,
      })
      .from(users)
      .leftJoin(
        calls,
        and(eq(calls.salespersonId, users.id), or(lists.OVERDUE, lists.DONE_THIS_WEEK)),
      )
      .where(eq(users.role, 'SALESPERSON'))
      .groupBy(users.id)
      .having(or(users.active, sql`${done} > 0`))
      .orderBy(asc(users.name), asc(users.id));
  }

  private select(db: Db = this.database.db) {
    return db
      .select(call)
      .from(calls)
      .innerJoin(leads, eq(leads.id, calls.leadId))
      .innerJoin(users, eq(users.id, calls.salespersonId))
      .$dynamic();
  }
}
