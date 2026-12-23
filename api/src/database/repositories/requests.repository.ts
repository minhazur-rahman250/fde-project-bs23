import { Injectable } from '@nestjs/common';
import { and, asc, count, desc, eq, gte, ilike, inArray, lte, sql, type SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { DateRange, LocalDate, RequestStatus, Role, YearPart } from '../../domain/types.js';
import type { Found, Paging } from '../../platform/paging.js';
import type { Db } from '../database.js';
import { decisions, leaveRequests, leaveTypes, requestParts, users } from '../schema.js';
import { containing } from './people.repository.js';

export const requester = alias(users, 'requester');
const decider = alias(users, 'decider');

export interface RequestRecord {
  id: number;
  employee: { id: number; name: string; role: Role; teamId: number | null };
  leaveType: { id: number; name: string };
  startDate: LocalDate;
  endDate: LocalDate;
  workingDays: number;
  reason: string;
  status: RequestStatus;
  createdAt: Date;
  cancelledAt: Date | null;
  parts: YearPart[];
  decision: {
    decider: { id: number; name: string };
    outcome: 'approved' | 'rejected';
    comment: string | null;
    decidedAt: Date;
  } | null;
}

export interface RequestFilter {
  status?: RequestStatus | undefined;
  leaveTypeId?: number | undefined;
  from?: LocalDate | undefined;
  to?: LocalDate | undefined;
  name?: string | undefined;
}

export const REQUEST_SORTS = ['start_date', '-start_date', 'created_at', '-created_at'] as const;
export type RequestSort = (typeof REQUEST_SORTS)[number];

const ORDER: Record<RequestSort, SQL[]> = {
  start_date: [asc(leaveRequests.startDate), asc(leaveRequests.id)],
  '-start_date': [desc(leaveRequests.startDate), desc(leaveRequests.id)],
  created_at: [asc(leaveRequests.createdAt), asc(leaveRequests.id)],
  '-created_at': [desc(leaveRequests.createdAt), desc(leaveRequests.id)],
};

const isPending = sql`${leaveRequests.status} = 'pending'`;
/** Pending first, oldest submitted first; then decided ones, newest first. */
export const QUEUE_ORDER: SQL[] = [
  sql`${isPending} desc`,
  sql`case when ${isPending} then ${leaveRequests.createdAt} end asc`,
  sql`case when ${isPending} then ${leaveRequests.id} end asc`,
  ...ORDER['-created_at'],
];

export const orderFor = (sort: RequestSort): SQL[] => ORDER[sort];

export function matching(filter: RequestFilter): SQL | undefined {
  const { status, leaveTypeId, from, to, name } = filter;
  return and(
    status ? eq(leaveRequests.status, status) : undefined,
    leaveTypeId ? eq(leaveRequests.leaveTypeId, leaveTypeId) : undefined,
    from ? gte(leaveRequests.endDate, from) : undefined,
    to ? lte(leaveRequests.startDate, to) : undefined,
    name ? ilike(requester.name, containing(name)) : undefined,
  );
}

@Injectable()
export class RequestsRepository {
  async list(
    db: Db,
    where: SQL | undefined,
    order: SQL[],
    paging: Paging,
  ): Promise<Found<RequestRecord>> {
    const rows = await this.rows(db, where)
      .orderBy(...order)
      .limit(paging.limit)
      .offset(paging.offset);
    const [row] = await db
      .select({ total: count() })
      .from(leaveRequests)
      .innerJoin(requester, eq(requester.id, leaveRequests.userId))
      .where(where);
    return { items: await this.withParts(db, rows), total: row?.total ?? 0 };
  }

  /** One request, only when it also meets `scope`. */
  async find(db: Db, id: number, scope?: SQL): Promise<RequestRecord | null> {
    const rows = await this.rows(db, and(eq(leaveRequests.id, id), scope));
    return (await this.withParts(db, rows))[0] ?? null;
  }

  live(db: Db, userId: number, range: DateRange): Promise<DateRange[]> {
    return db
      .select({ start: leaveRequests.startDate, end: leaveRequests.endDate })
      .from(leaveRequests)
      .where(
        and(
          eq(leaveRequests.userId, userId),
          inArray(leaveRequests.status, ['pending', 'approved']),
          lte(leaveRequests.startDate, range.end),
          gte(leaveRequests.endDate, range.start),
        ),
      );
  }

  async insert(
    tx: Db,
    request: typeof leaveRequests.$inferInsert,
    parts: YearPart[],
  ): Promise<number> {
    const [row] = await tx.insert(leaveRequests).values(request).returning({
      id: leaveRequests.id,
    });
    const leaveRequestId = row!.id;
    await tx.insert(requestParts).values(parts.map((part) => ({ leaveRequestId, ...part })));
    return leaveRequestId;
  }

  async setStatus(tx: Db, id: number, status: RequestStatus, cancelledAt?: Date): Promise<void> {
    await tx.update(leaveRequests).set({ status, cancelledAt }).where(eq(leaveRequests.id, id));
  }

  async insertDecision(tx: Db, decision: typeof decisions.$inferInsert): Promise<void> {
    await tx.insert(decisions).values(decision);
  }

  private rows(db: Db, where: SQL | undefined) {
    return db
      .select({
        id: leaveRequests.id,
        employee: {
          id: requester.id,
          name: requester.name,
          role: requester.role,
          teamId: requester.teamId,
        },
        leaveType: { id: leaveTypes.id, name: leaveTypes.name },
        startDate: leaveRequests.startDate,
        endDate: leaveRequests.endDate,
        workingDays: leaveRequests.workingDays,
        reason: leaveRequests.reason,
        status: leaveRequests.status,
        createdAt: leaveRequests.createdAt,
        cancelledAt: leaveRequests.cancelledAt,
        decision: {
          outcome: decisions.outcome,
          comment: decisions.comment,
          decidedAt: decisions.decidedAt,
        },
        decider: { id: decider.id, name: decider.name },
      })
      .from(leaveRequests)
      .innerJoin(requester, eq(requester.id, leaveRequests.userId))
      .innerJoin(leaveTypes, eq(leaveTypes.id, leaveRequests.leaveTypeId))
      .leftJoin(decisions, eq(decisions.leaveRequestId, leaveRequests.id))
      .leftJoin(decider, eq(decider.id, decisions.deciderUserId))
      .where(where);
  }

  private async withParts(
    db: Db,
    rows: Awaited<ReturnType<RequestsRepository['rows']>>,
  ): Promise<RequestRecord[]> {
    if (rows.length === 0) return [];
    const ids = rows.map((row) => row.id);
    const parts = await db
      .select()
      .from(requestParts)
      .where(inArray(requestParts.leaveRequestId, ids))
      .orderBy(asc(requestParts.year));
    return rows.map(({ decider: decidedBy, decision, ...row }) => ({
      ...row,
      decision: decision && decidedBy ? { ...decision, decider: decidedBy } : null,
      parts: parts
        .filter((part) => part.leaveRequestId === row.id)
        .map(({ year, workingDays }) => ({ year, workingDays })),
    }));
  }
}
