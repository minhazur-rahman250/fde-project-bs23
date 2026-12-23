import { Injectable } from '@nestjs/common';
import { and, asc, desc, eq, inArray, lte, sql, sum } from 'drizzle-orm';
import type { EmployeeUsage } from '../../domain/balance.js';
import type { YearUsage } from '../../domain/types.js';
import type { Db } from '../database.js';
import { entitlements, leaveRequests, leaveTypes, requestParts, users } from '../schema.js';

export interface LeaveTypeRecord {
  id: number;
  name: string;
}

@Injectable()
export class LeaveTypesRepository {
  list(db: Db): Promise<LeaveTypeRecord[]> {
    return db
      .select({ id: leaveTypes.id, name: leaveTypes.name })
      .from(leaveTypes)
      .orderBy(asc(leaveTypes.id));
  }

  async find(db: Db, id: number): Promise<LeaveTypeRecord | null> {
    const [type] = await db
      .select({ id: leaveTypes.id, name: leaveTypes.name })
      .from(leaveTypes)
      .where(eq(leaveTypes.id, id));
    return type ?? null;
  }

  async insert(db: Db, name: string, createdAt: Date): Promise<number> {
    const [row] = await db
      .insert(leaveTypes)
      .values({ name, createdAt })
      .returning({ id: leaveTypes.id });
    return row!.id;
  }

  /** Yearly days per leave type: the year's own, or the latest earlier year's (BAL-5). */
  async yearlyDays(db: Db, year: number): Promise<Map<number, number>> {
    const rows = await db
      .selectDistinctOn([entitlements.leaveTypeId], {
        typeId: entitlements.leaveTypeId,
        days: entitlements.yearlyDays,
      })
      .from(entitlements)
      .where(lte(entitlements.year, year))
      .orderBy(entitlements.leaveTypeId, desc(entitlements.year));
    return new Map(rows.map((row) => [row.typeId, row.days]));
  }

  /** Saves the copied yearly days when the year has none, then locks the row for the transaction. */
  async lockEntitlement(
    tx: Db,
    key: { typeId: number; year: number },
    now: Date,
    lock: 'share' | 'update',
  ): Promise<void> {
    const yearlyDays = (await this.yearlyDays(tx, key.year)).get(key.typeId) ?? 0;
    await tx
      .insert(entitlements)
      .values({ leaveTypeId: key.typeId, year: key.year, yearlyDays, updatedAt: now })
      .onConflictDoNothing();
    await tx.select({ id: entitlements.id }).from(entitlements).where(this.keyIs(key)).for(lock);
  }

  async setYearlyDays(
    tx: Db,
    key: { typeId: number; year: number },
    yearlyDays: number,
    now: Date,
  ): Promise<void> {
    await tx
      .insert(entitlements)
      .values({ leaveTypeId: key.typeId, year: key.year, yearlyDays, updatedAt: now })
      .onConflictDoUpdate({
        target: [entitlements.leaveTypeId, entitlements.year],
        set: { yearlyDays, updatedAt: now },
      });
  }

  /** What one person has used of every leave type in one year; balances are never stored (BAL-4). */
  async usageByType(db: Db, userId: number, year: number): Promise<Map<number, YearUsage>> {
    const yearly = await this.yearlyDays(db, year);
    const rows = await db
      .select({
        typeId: leaveRequests.leaveTypeId,
        status: leaveRequests.status,
        days: sum(requestParts.workingDays).mapWith(Number),
      })
      .from(requestParts)
      .innerJoin(leaveRequests, eq(leaveRequests.id, requestParts.leaveRequestId))
      .where(and(eq(leaveRequests.userId, userId), eq(requestParts.year, year)))
      .groupBy(leaveRequests.leaveTypeId, leaveRequests.status);
    const days = (typeId: number, status: string) =>
      rows.find((row) => row.typeId === typeId && row.status === status)?.days ?? 0;
    return new Map(
      [...yearly].map(([typeId, yearlyDays]) => [
        typeId,
        {
          year,
          yearlyDays,
          approvedDays: days(typeId, 'approved'),
          pendingDays: days(typeId, 'pending'),
        },
      ]),
    );
  }

  /** Usage of one leave type in several years. */
  async usage(db: Db, userId: number, typeId: number, years: number[]): Promise<YearUsage[]> {
    const usages: YearUsage[] = [];
    for (const year of years) {
      const usage = (await this.usageByType(db, userId, year)).get(typeId);
      if (usage) usages.push(usage);
    }
    return usages;
  }

  /** Approved plus pending days of everyone for one leave type and year (HR-5). */
  usedByEveryone(db: Db, key: { typeId: number; year: number }): Promise<EmployeeUsage[]> {
    return db
      .select({ name: users.name, usedDays: sum(requestParts.workingDays).mapWith(Number) })
      .from(requestParts)
      .innerJoin(leaveRequests, eq(leaveRequests.id, requestParts.leaveRequestId))
      .innerJoin(users, eq(users.id, leaveRequests.userId))
      .where(
        and(
          eq(leaveRequests.leaveTypeId, key.typeId),
          eq(requestParts.year, key.year),
          inArray(leaveRequests.status, ['approved', 'pending']),
        ),
      )
      .groupBy(users.id, users.name)
      .orderBy(sql`${users.name}`, users.id);
  }

  private keyIs(key: { typeId: number; year: number }) {
    return and(eq(entitlements.leaveTypeId, key.typeId), eq(entitlements.year, key.year));
  }
}
