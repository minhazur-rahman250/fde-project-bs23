import { Injectable } from '@nestjs/common';
import { Database } from '../../database/database.js';
import { LeaveTypesRepository } from '../../database/repositories/leave-types.repository.js';
import {
  matching,
  orderFor,
  RequestsRepository,
  type RequestRecord,
} from '../../database/repositories/requests.repository.js';
import { TransactionRunner } from '../../database/transaction-runner.js';
import { and } from 'drizzle-orm';
import { availableDays, shortfallAtSubmit, shortfallMessage } from '../../domain/balance.js';
import { countWorkingDays, splitByYear, validateDates } from '../../domain/dates.js';
import { findOverlap, overlapMessage } from '../../domain/overlap.js';
import { nextStatus } from '../../domain/states.js';
import type { FieldError } from '../../domain/types.js';
import { Clock } from '../../platform/clock.js';
import { conflict, invalid, notFound } from '../../platform/errors.js';
import { pagingOf } from '../../platform/paging.js';
import { check } from '../../platform/validation.js';
import type { Caller } from '../auth/caller.js';
import { ScopeService } from '../auth/scope.service.js';
import {
  CreateLeaveRequestDto,
  PreviewDto,
  type ListRequestsQuery,
  type PreviewView,
} from './leave-requests.dto.js';

@Injectable()
export class LeaveRequestsService {
  constructor(
    private readonly database: Database,
    private readonly requests: RequestsRepository,
    private readonly types: LeaveTypesRepository,
    private readonly transactions: TransactionRunner,
    private readonly scope: ScopeService,
    private readonly clock: Clock,
  ) {}

  /** The working days and the days left, without saving anything. */
  async preview(caller: Caller, body: unknown): Promise<PreviewView> {
    const dto = await check(PreviewDto, body, (good) => this.requestErrors(good));
    const parts = splitByYear(dto.start_date, dto.end_date);
    const years = parts.map((part) => part.year);
    const { db } = this.database;
    const usages = await this.types.usage(db, caller.userId, dto.leave_type_id, years);
    return {
      working_days: countWorkingDays(dto.start_date, dto.end_date),
      parts: parts.map(({ year, workingDays }) => {
        const usage = usages.find((u) => u.year === year);
        const available = usage ? availableDays(usage) : 0;
        return {
          year,
          working_days: workingDays,
          available_before: available,
          available_after: available - workingDays,
        };
      }),
    };
  }

  /** Saves a pending request when it overlaps nothing and every year has enough days. */
  async create(caller: Caller, body: unknown): Promise<RequestRecord> {
    const dto = await check(CreateLeaveRequestDto, body, (good) => this.requestErrors(good));
    const range = { start: dto.start_date, end: dto.end_date };
    const typeId = dto.leave_type_id;
    const now = this.clock.now();

    return this.transactions.forRequester(caller.userId, async (tx) => {
      const overlap = findOverlap(range, await this.requests.live(tx, caller.userId, range));
      if (overlap) throw conflict(overlapMessage(overlap));

      const parts = splitByYear(range.start, range.end);
      const years = parts.map((part) => part.year);
      for (const year of years) {
        // Shared with other requests, but HR cannot lower the yearly days until this is saved.
        await this.types.lockEntitlement(tx, { typeId, year }, now, 'share');
      }
      const usages = await this.types.usage(tx, caller.userId, typeId, years);
      const shortfall = shortfallAtSubmit(parts, usages);
      if (shortfall) {
        const type = await this.types.find(tx, typeId);
        throw conflict(shortfallMessage(type?.name ?? '', shortfall, parts));
      }
      const id = await this.requests.insert(
        tx,
        {
          userId: caller.userId,
          leaveTypeId: typeId,
          startDate: range.start,
          endDate: range.end,
          workingDays: countWorkingDays(range.start, range.end),
          reason: dto.reason,
          status: 'pending',
          createdAt: now,
        },
        parts,
      );
      return (await this.requests.find(tx, id))!;
    });
  }

  list(caller: Caller, query: ListRequestsQuery) {
    if (query.from && query.to && query.from > query.to) {
      throw invalid([
        { field: 'from', message: 'The start of the range must be on or before its end.' },
      ]);
    }
    const filter = matching({
      status: query.status,
      leaveTypeId: query.leave_type_id,
      from: query.from,
      to: query.to,
      name: query.q,
    });
    const where = and(this.scope.requests(caller, query.mine === 'true'), filter);
    return this.requests.list(this.database.db, where, orderFor(query.sort), pagingOf(query));
  }

  async get(caller: Caller, id: number): Promise<RequestRecord> {
    const request = await this.requests.find(this.database.db, id, this.scope.requests(caller));
    if (!request) throw notFound();
    return request;
  }

  /** Only the requester can cancel, and only while pending (ST-2). */
  cancel(caller: Caller, id: number): Promise<RequestRecord> {
    return this.transactions.forRequester(caller.userId, async (tx) => {
      const request = await this.requests.find(tx, id, this.scope.requests(caller, true));
      if (!request) throw notFound();
      const status = nextStatus(request.status, 'cancel');
      if (!status) throw conflict('Only pending requests can be cancelled.');
      await this.requests.setStatus(tx, id, status, this.clock.now());
      return (await this.requests.find(tx, id))!;
    });
  }

  private async requestErrors(dto: Partial<PreviewDto>): Promise<FieldError[]> {
    const errors: FieldError[] = [];
    if (dto.leave_type_id !== undefined) {
      const type = await this.types.find(this.database.db, dto.leave_type_id);
      if (!type) errors.push({ field: 'leave_type_id', message: 'Choose a leave type.' });
    }
    if (dto.start_date !== undefined && dto.end_date !== undefined) {
      errors.push(...validateDates(dto.start_date, dto.end_date, this.clock.today()));
    }
    return errors;
  }
}
