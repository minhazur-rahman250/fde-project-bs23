import { Injectable } from '@nestjs/common';
import { Clock } from '../common/clock.js';
import {
  breaksUnique,
  fieldError,
  Refusal,
  wrongField,
  type FieldError,
} from '../common/errors.js';
import type { Paging } from '../common/paging.js';
import { CallsRepository, type CallRow } from '../database/calls.repository.js';
import { Database, type Db } from '../database/database.js';
import { HistoryRepository } from '../database/history.repository.js';
import { LeadsRepository } from '../database/leads.repository.js';
import { ONE_CALL_AT_A_TIME } from '../database/schema.js';
import { UsersRepository } from '../database/users.repository.js';
import { checkNewTime } from '../domain/calls.js';
import { fromDhaka } from '../domain/dhaka.js';
import type { Caller } from '../domain/types.js';
import type { CallQuery, MoveCallBody, NewCallBody, NewTimeBody } from './call.bodies.js';
import { toCallView, type CallListView, type CallPageView, type CallView } from './call.view.js';

type Finished = 'DONE' | 'CANCELLED';

/** The fields have been checked before any of these methods runs. */
@Injectable()
export class CallsService {
  constructor(
    private readonly database: Database,
    private readonly calls: CallsRepository,
    private readonly leads: LeadsRepository,
    private readonly users: UsersRepository,
    private readonly history: HistoryRepository,
    private readonly clock: Clock,
  ) {}

  /** A time that does not exist already has its own error. */
  timeErrors({ date, time }: NewTimeBody): FieldError[] {
    const dueAt = typeof date === 'string' && typeof time === 'string' && fromDhaka(date, time);
    const problem = dueAt && checkNewTime(dueAt, this.clock.now());
    return problem ? [fieldError('date', problem)] : [];
  }

  async list(caller: Caller, query: CallQuery): Promise<CallListView> {
    const now = this.clock.now();
    const { list, page, pageSize } = query;
    const { items, counts } = await this.calls.search(caller, query, now);
    const calls = items.map((call) => toCallView(call, now));
    return { items: calls, page, pageSize, total: counts[list], counts };
  }

  async ofLead(leadId: string, { page, pageSize }: Paging): Promise<CallPageView> {
    const now = this.clock.now();
    const { items, total } = await this.calls.ofLead(leadId, { page, pageSize });
    return { items: items.map((call) => toCallView(call, now)), page, pageSize, total };
  }

  plan(caller: Caller, leadId: string, body: NewCallBody): Promise<CallView> {
    const { kind, note } = body;
    const dueAt = fromDhaka(body.date, body.time)!;
    return this.refusingTakenTime(caller, dueAt, () =>
      this.database.transaction(async (tx) => {
        const lead = await this.leads.lockVisible(tx, caller, leadId);
        if (!lead) throw new Refusal('NOT_FOUND');
        // The manager may have closed this account a moment ago.
        if (!(await this.users.holdActiveSalesperson(tx, caller.id))) {
          throw new Refusal('NOT_SIGNED_IN');
        }
        const about = { leadId, kind, dueAt, note };
        const id = await this.calls.insert(tx, { ...about, salespersonId: caller.id });
        await this.history.insert(tx, {
          leadId,
          actorId: caller.id,
          kind: 'CALL_PLANNED',
          callId: id,
          callKind: kind,
          dueAt,
          words: note,
          happenedAt: this.clock.now(),
        });
        return this.view(tx, caller, id);
      }),
    );
  }

  move(caller: Caller, id: string, body: MoveCallBody): Promise<CallView> {
    const dueAt = fromDhaka(body.date, body.time)!;
    return this.refusingTakenTime(caller, dueAt, () =>
      this.change(caller, id, async (tx, call) => {
        if (call.dueAt.getTime() === dueAt.getTime()) throw wrongField('time', 'SAME_TIME');
        await this.calls.update(tx, id, { dueAt });
        return { kind: 'CALL_MOVED', dueAt, oldDueAt: call.dueAt, words: body.reason };
      }),
    );
  }

  finish(caller: Caller, id: string, state: Finished, outcome: string): Promise<CallView> {
    return this.change(caller, id, async (tx, call) => {
      await this.calls.update(tx, id, { state, outcome, finishedAt: this.clock.now() });
      return { kind: `CALL_${state}`, dueAt: call.dueAt, words: outcome };
    });
  }

  /** Holds the lead of a planned call while it changes, and saves what the work tells. */
  private change(
    caller: Caller,
    id: string,
    work: (tx: Db, call: CallRow) => Promise<Told>,
  ): Promise<CallView> {
    return this.database.transaction(async (tx) => {
      const found = await this.calls.findVisible(caller, id, tx);
      const lead = found && (await this.leads.lockVisible(tx, caller, found.lead.id));
      if (!lead) throw new Refusal('NOT_FOUND');
      // Read again, because it may have changed before the lead was held.
      const call = (await this.calls.findVisible(caller, id, tx))!;
      if (call.state !== 'PLANNED') throw new Refusal('CALL_FINISHED');
      const told = await work(tx, call);
      await this.history.insert(tx, {
        ...told,
        leadId: lead.id,
        actorId: caller.id,
        callId: id,
        callKind: call.kind,
        happenedAt: this.clock.now(),
      });
      return this.view(tx, caller, id);
    });
  }

  private async view(tx: Db, caller: Caller, id: string): Promise<CallView> {
    return toCallView((await this.calls.findVisible(caller, id, tx))!, this.clock.now());
  }

  /** The unique index decides, so two requests at the same moment cannot both succeed (SR-23). */
  private async refusingTakenTime<T>(
    caller: Caller,
    dueAt: Date,
    save: () => Promise<T>,
  ): Promise<T> {
    try {
      return await save();
    } catch (error) {
      if (!breaksUnique(error, ONE_CALL_AT_A_TIME)) throw error;
      const holder = await this.calls.holderOf(caller.id, dueAt);
      throw new Refusal('TIME_TAKEN', { clashes: holder ? [holder] : [] });
    }
  }
}

interface Told {
  kind: 'CALL_MOVED' | 'CALL_DONE' | 'CALL_CANCELLED';
  dueAt: Date;
  oldDueAt?: Date;
  words: string;
}
