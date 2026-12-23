import { Injectable } from '@nestjs/common';
import { Clock } from '../common/clock.js';
import {
  breaksUnique,
  fieldError,
  Refusal,
  wrongField,
  type FieldError,
} from '../common/errors.js';
import { isId } from '../common/fields.js';
import type { Paging } from '../common/paging.js';
import { SecurityLog } from '../common/security-log.js';
import { CallsRepository } from '../database/calls.repository.js';
import { Database, type Db } from '../database/database.js';
import { HistoryRepository } from '../database/history.repository.js';
import { LeadsRepository, type LeadRow } from '../database/leads.repository.js';
import { ONE_CALL_AT_A_TIME } from '../database/schema.js';
import { UsersRepository } from '../database/users.repository.js';
import { toStandardPhone } from '../domain/phone.js';
import type { Caller } from '../domain/types.js';
import type { EditLeadBody, LeadQuery, NewLeadBody } from './lead.bodies.js';
import type { HistoryPageView, LeadPageView, LeadView } from './lead.view.js';

const EDITABLE = ['name', 'phone', 'note'] as const;

/** The fields have been checked before any of these methods runs. */
@Injectable()
export class LeadsService {
  private readonly security = new SecurityLog();

  constructor(
    private readonly database: Database,
    private readonly leads: LeadsRepository,
    private readonly calls: CallsRepository,
    private readonly users: UsersRepository,
    private readonly history: HistoryRepository,
    private readonly clock: Clock,
  ) {}

  /** Who a new lead may belong to (SR-13, SR-14). */
  async salespersonErrors(caller: Caller, id: unknown): Promise<FieldError[]> {
    if (caller.role === 'SALESPERSON') {
      return id === undefined || id === caller.id ? [] : [fieldError('salespersonId', 'NOT_YOURS')];
    }
    const user = isId(id) ? await this.users.findById(id) : undefined;
    const isFine = user?.active && user.role === 'SALESPERSON';
    return isFine ? [] : [fieldError('salespersonId', 'CHOOSE_SALESPERSON')];
  }

  async create(caller: Caller, body: NewLeadBody): Promise<LeadView> {
    const salespersonId = body.salespersonId ?? caller.id;
    return this.database.transaction(async (tx) => {
      await this.holdSalesperson(tx, salespersonId);
      const now = this.clock.now();
      const id = await this.leads.insert(tx, {
        name: body.name,
        phone: toStandardPhone(body.phone)!,
        note: body.note,
        salespersonId,
        createdAt: now,
      });
      const entry = { leadId: id, actorId: caller.id, happenedAt: now };
      await this.history.insert(tx, { ...entry, kind: 'LEAD_SAVED' });
      return this.open(caller, id, tx);
    });
  }

  async search(caller: Caller, { q, salespersonId, page, pageSize }: LeadQuery) {
    const filter = { text: q, salespersonId, page, pageSize };
    const { items, total } = await this.leads.search(caller, filter);
    return { items, page, pageSize, total } satisfies LeadPageView;
  }

  async open(caller: Caller, id: string, db: Db = this.database.db): Promise<LeadView> {
    const lead = await this.leads.findVisible(caller, id, db);
    if (!lead) throw new Refusal('NOT_FOUND');
    return lead;
  }

  async historyOf(leadId: string, { page, pageSize }: Paging): Promise<HistoryPageView> {
    const { items, total } = await this.history.ofLead(leadId, { page, pageSize });
    return { items, page, pageSize, total };
  }

  edit(caller: Caller, id: string, body: EditLeadBody): Promise<LeadView> {
    return this.change(caller, id, async (tx, lead) => {
      if (lead.version !== body.version) throw new Refusal('LEAD_CHANGED');
      const phone = body.phone === undefined ? undefined : toStandardPhone(body.phone)!;
      const wanted = { name: body.name, phone, note: body.note };
      const changes = EDITABLE.flatMap((field) => {
        const [from, to] = [lead[field], wanted[field] ?? lead[field]];
        return from === to ? [] : [{ field, from, to }];
      });
      if (changes.length === 0) return;
      await this.leads.update(tx, id, wanted);
      await this.history.insert(tx, {
        leadId: id,
        actorId: caller.id,
        kind: 'LEAD_EDITED',
        changes,
        happenedAt: this.clock.now(),
      });
    });
  }

  /** The lead and its planned calls go together, or nothing does (BR-07). */
  async handOver(caller: Caller, id: string, salespersonId: string): Promise<LeadView> {
    try {
      const lead = await this.change(caller, id, async (tx, { salesperson }) => {
        if (salesperson.id === salespersonId) throw wrongField('salespersonId', 'SAME_SALESPERSON');
        await this.holdSalesperson(tx, salespersonId);
        await this.refuseClashes(id, salespersonId, tx);
        await this.calls.giveTo(tx, id, salespersonId);
        await this.leads.update(tx, id, { salespersonId });
        await this.history.insert(tx, {
          leadId: id,
          actorId: caller.id,
          kind: 'HANDED_OVER',
          fromSalespersonId: salesperson.id,
          toSalespersonId: salespersonId,
          happenedAt: this.clock.now(),
        });
      });
      this.security.record('LEAD_HANDED_OVER', caller.id, id);
      return lead;
    } catch (error) {
      // The new salesperson planned a call for one of these times at the same moment.
      if (breaksUnique(error, ONE_CALL_AT_A_TIME)) await this.refuseClashes(id, salespersonId);
      throw error;
    }
  }

  private async refuseClashes(id: string, salespersonId: string, db?: Db): Promise<void> {
    const clashes = await this.calls.clashes(id, salespersonId, db);
    if (clashes.length > 0) throw new Refusal('CALLS_CLASH', { clashes });
  }

  private async holdSalesperson(tx: Db, id: string): Promise<void> {
    if (await this.users.holdActiveSalesperson(tx, id)) return;
    throw wrongField('salespersonId', 'CHOOSE_SALESPERSON');
  }

  /** Holds the lead while it is checked and changed. */
  private change(
    caller: Caller,
    id: string,
    work: (tx: Db, lead: LeadRow) => Promise<void>,
  ): Promise<LeadView> {
    return this.database.transaction(async (tx) => {
      const lead = await this.leads.lockVisible(tx, caller, id);
      if (!lead) throw new Refusal('NOT_FOUND');
      await work(tx, lead);
      return this.open(caller, id, tx);
    });
  }
}
