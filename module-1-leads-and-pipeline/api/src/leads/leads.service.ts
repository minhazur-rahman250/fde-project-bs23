import { Injectable } from '@nestjs/common';
import { Clock } from '../common/clock.js';
import {
  invalidFields,
  isPhoneTaken,
  leadChanged,
  leadClosed,
  leadNotFound,
  phoneSaved,
  stepNotAllowed,
} from '../common/errors.js';
import { Database, type Db } from '../database/database.js';
import { HistoryRepository } from '../database/history.repository.js';
import { LeadsRepository, type LeadRow } from '../database/leads.repository.js';
import { hasChanges, type LeadDetails } from '../domain/leads.js';
import { toStandardPhone } from '../domain/phone.js';
import { canMove, isClosed } from '../domain/steps.js';
import type { Caller } from '../domain/types.js';
import { waitingLimit } from '../domain/waiting.js';
import type { EditLeadBody, LeadQuery, MoveBody, NewLeadBody } from './lead.bodies.js';
import { toLeadView, type LeadPageView, type LeadView } from './lead.view.js';

/** The fields have been checked before any of these methods runs. */
@Injectable()
export class LeadsService {
  constructor(
    private readonly database: Database,
    private readonly leads: LeadsRepository,
    private readonly history: HistoryRepository,
    private readonly clock: Clock,
  ) {}

  async create(caller: Caller, body: NewLeadBody): Promise<LeadView> {
    const now = this.clock.now();
    const phone = toStandardPhone(body.phone)!;
    const id = await this.refusingSavedPhone(caller, phone, () =>
      this.leads.insert({
        name: body.name,
        phone,
        source: body.source,
        note: body.note || null,
        amountTaka: body.amount,
        salespersonId: body.salespersonId ?? caller.id,
        cameInAt: now,
        lastTouchedAt: now,
      }),
    );
    return this.open(caller, id);
  }

  async search(caller: Caller, query: LeadQuery): Promise<LeadPageView> {
    const now = this.clock.now();
    const { page, pageSize } = query;
    const { items, total } = await this.leads.search(caller, {
      text: query.q,
      step: query.step,
      touchedBefore: query.waiting === 'true' ? waitingLimit(now) : undefined,
      salespersonId: caller.role === 'OWNER' ? query.salespersonId : undefined,
      page,
      pageSize,
    });
    return { items: items.map((lead) => toLeadView(lead, now)), page, pageSize, total };
  }

  async open(caller: Caller, id: string, db: Db = this.database.db): Promise<LeadView> {
    const lead = await this.leads.findVisible(caller, id, db);
    if (!lead) throw leadNotFound();
    return toLeadView(lead, this.clock.now());
  }

  async edit(caller: Caller, id: string, body: EditLeadBody): Promise<LeadView> {
    const phone = body.phone === undefined ? undefined : toStandardPhone(body.phone)!;
    return this.refusingSavedPhone(caller, phone, () =>
      this.change(caller, id, async (tx, lead) => {
        if (isClosed(lead.step)) throw leadClosed();
        if (lead.version !== body.version) throw leadChanged();
        const after: LeadDetails = {
          name: body.name ?? lead.name,
          phone: phone ?? lead.phone,
          source: body.source ?? lead.source,
          note: body.note === undefined ? lead.note : body.note || null,
          amount: body.amount ?? lead.amount,
        };
        if (!hasChanges(lead, after)) return;
        const { amount: amountTaka, ...details } = after;
        await this.leads.update(tx, id, {
          ...details,
          amountTaka,
          lastTouchedAt: this.clock.now(),
        });
      }),
    );
  }

  async move(caller: Caller, id: string, body: MoveBody): Promise<LeadView> {
    const { step } = body;
    const lostReason = body.lostReason ?? null;
    const lostReasonText = body.lostReasonText || null;
    return this.change(caller, id, async (tx, lead) => {
      if (isClosed(lead.step)) throw leadClosed();
      if (!canMove(lead.step, step)) throw stepNotAllowed();
      const now = this.clock.now();
      await this.leads.update(tx, id, { step, lostReason, lostReasonText, lastTouchedAt: now });
      await this.history.insert(tx, {
        leadId: id,
        actorId: caller.id,
        kind: 'STEP',
        fromStep: lead.step,
        toStep: step,
        lostReason,
        lostReasonText,
        happenedAt: now,
      });
    });
  }

  async handOver(caller: Caller, id: string, salespersonId: string): Promise<LeadView> {
    return this.change(caller, id, async (tx, lead) => {
      if (lead.salesperson.id === salespersonId) {
        const message = 'This lead is already with that salesperson.';
        throw invalidFields([{ field: 'salespersonId', message }]);
      }
      if (isClosed(lead.step)) throw leadClosed();
      await this.leads.update(tx, id, { salespersonId });
      await this.history.insert(tx, {
        leadId: id,
        actorId: caller.id,
        kind: 'HAND_OVER',
        fromSalespersonId: lead.salesperson.id,
        toSalespersonId: salespersonId,
        happenedAt: this.clock.now(),
      });
    });
  }

  /** Holds the lead while it is checked and changed; everything is saved together or not at all. */
  private change(
    caller: Caller,
    id: string,
    work: (tx: Db, lead: LeadRow) => Promise<void>,
  ): Promise<LeadView> {
    return this.database.transaction(async (tx) => {
      const lead = await this.leads.lockVisible(tx, caller, id);
      if (!lead) throw leadNotFound();
      await work(tx, lead);
      return this.open(caller, id, tx);
    });
  }

  private async refusingSavedPhone<T>(
    caller: Caller,
    phone: string | undefined,
    save: () => Promise<T>,
  ): Promise<T> {
    try {
      return await save();
    } catch (error) {
      if (!phone || !isPhoneTaken(error)) throw error;
      const holder =
        caller.role === 'OWNER' ? await this.leads.findByPhone(caller, phone) : undefined;
      throw phoneSaved(caller, holder);
    }
  }
}
