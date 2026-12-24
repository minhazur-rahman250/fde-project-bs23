import { Injectable } from '@nestjs/common';
import { Clock } from '../common/clock.js';
import { Refusal } from '../common/errors.js';
import type { Paging } from '../common/paging.js';
import { Database, type Db } from '../database/database.js';
import { DealsRepository, type DealRow } from '../database/deals.repository.js';
import { HistoryRepository, type NewHistoryEntry } from '../database/history.repository.js';
import { QuotationsRepository } from '../database/quotations.repository.js';
import { toStandardPhone } from '../domain/phone.js';
import { closeAs, isClosed, statusNow } from '../domain/quotations.js';
import type { Caller, FieldChange } from '../domain/types.js';
import { toQuotationView } from '../quotations/quotation.view.js';
import type { DealQuery, EditDealBody, NewDealBody } from './deal.bodies.js';
import type { DealPageView, HistoryPageView, OpenDealView } from './deal.view.js';

/** What a change tells the history; the deal, person and time are added when it is saved. */
export type Told = Omit<NewHistoryEntry, 'dealId' | 'actorId' | 'happenedAt'>;

const EDITABLE = ['customer', 'phone', 'note', 'expectedAmount'] as const;

/** The fields have been checked before any of these methods runs. */
@Injectable()
export class DealsService {
  constructor(
    private readonly database: Database,
    private readonly deals: DealsRepository,
    private readonly quotations: QuotationsRepository,
    private readonly history: HistoryRepository,
    private readonly clock: Clock,
  ) {}

  create(caller: Caller, body: NewDealBody): Promise<OpenDealView> {
    const { customer, note, expectedAmount } = body;
    const phone = toStandardPhone(body.phone)!;
    return this.database.transaction(async (tx) => {
      const now = this.clock.now();
      const about = { customer, phone, note, expectedAmount };
      const id = await this.deals.insert(tx, {
        ...about,
        salespersonId: caller.id,
        createdAt: now,
      });
      const entry = { dealId: id, actorId: caller.id, happenedAt: now };
      await this.history.insert(tx, [{ ...entry, kind: 'DEAL_SAVED', amount: expectedAmount }]);
      return this.open(caller, id, tx);
    });
  }

  async search(caller: Caller, query: DealQuery): Promise<DealPageView> {
    const { q, stage, wonIn, page, pageSize } = query;
    const filter = { text: q, stage, wonIn, page, pageSize };
    const { items, counts } = await this.deals.search(caller, filter);
    const found = items.length ? await this.quotations.latestOf(items.map(({ id }) => id)) : [];
    const now = this.clock.now();
    const latest = new Map(
      found.map(({ dealId, validUntil, status, number, total }) => [
        dealId,
        { number, total, status: statusNow({ status, validUntil }, now) },
      ]),
    );
    const total = stage ? counts[stage] : Object.values(counts).reduce((sum, n) => sum + n, 0);
    const deals = items.map((deal) => ({ ...deal, latest: latest.get(deal.id) ?? null }));
    return { items: deals, counts, page, pageSize, total };
  }

  /** A deal with every version of its quotations. */
  async open(caller: Caller, id: string, db: Db = this.database.db): Promise<OpenDealView> {
    const deal = await this.deals.findVisible(caller, id, db);
    if (!deal) throw new Refusal('NOT_FOUND');
    const now = this.clock.now();
    const versions = await this.quotations.ofDeal(id, db);
    return { ...deal, quotations: versions.map((version) => toQuotationView(version, now)) };
  }

  async historyOf(id: string, { page, pageSize }: Paging): Promise<HistoryPageView> {
    const now = this.clock.now();
    const { items, total } = await this.history.ofDeal(id, now, { page, pageSize });
    return { items, page, pageSize, total };
  }

  edit(caller: Caller, id: string, body: EditDealBody): Promise<OpenDealView> {
    return this.inOpenDeal(caller, id, async (tx, deal) => {
      if (deal.version !== body.version) throw new Refusal('DEAL_CHANGED');
      const wanted = {
        customer: body.customer,
        phone: body.phone === undefined ? undefined : toStandardPhone(body.phone)!,
        note: body.note,
        expectedAmount: body.expectedAmount,
      };
      const changes = EDITABLE.flatMap((field): FieldChange[] => {
        const [from, to] = [deal[field], wanted[field] ?? deal[field]];
        return from === to ? [] : [{ field, from: String(from), to: String(to) }];
      });
      if (changes.length === 0) return [];
      await this.deals.correct(tx, id, wanted);
      return [{ kind: 'DEAL_EDITED', changes }];
    });
  }

  lose(caller: Caller, id: string, reason: string): Promise<OpenDealView> {
    return this.inOpenDeal(caller, id, async (tx, _deal, now) => {
      const cancelled = await this.closeOthers(tx, id, 'CANCELLED', now);
      await this.deals.update(tx, id, { stage: 'LOST', lostReason: reason, closedAt: now });
      return [...cancelled, { kind: 'DEAL_LOST', words: reason }];
    });
  }

  /**
   * Every change of a deal and its quotations goes through here: it holds the deal, refuses a closed
   * one, and saves the change together with what it tells the history (BR-13).
   */
  inOpenDeal(
    caller: Caller,
    id: string,
    work: (tx: Db, deal: DealRow, now: Date) => Promise<Told[]>,
  ): Promise<OpenDealView> {
    return this.database.transaction(async (tx) => {
      const deal = await this.deals.lockVisible(tx, caller, id);
      if (!deal) throw new Refusal('NOT_FOUND');
      if (isClosed(deal.stage)) throw new Refusal('DEAL_CLOSED');
      // Read after the wait for the lock, so that the history is in the order of time.
      const now = this.clock.now();
      const told = await work(tx, deal, now);
      const entry = { dealId: id, actorId: caller.id, happenedAt: now };
      if (told.length > 0) {
        await this.history.insert(
          tx,
          told.map((one) => ({ ...one, ...entry })),
        );
      }
      return this.open(caller, id, tx);
    });
  }

  /** Closes the open quotations of a deal, except one, and tells which it closed. */
  async closeOthers(
    tx: Db,
    dealId: string,
    as: 'REJECTED' | 'CANCELLED',
    now: Date,
    exceptId?: string,
  ): Promise<Told[]> {
    const told: Told[] = [];
    const versions = await this.quotations.ofDeal(dealId, tx);
    for (const { id, total, status, validUntil } of versions.reverse()) {
      const next = id === exceptId ? null : closeAs({ status, validUntil }, now, as);
      if (!next) continue;
      const isExpired = next === 'EXPIRED';
      const closedAt = isExpired ? validUntil : now;
      await this.quotations.update(tx, id, { status: next, askedAt: null, closedAt });
      const kind = as === 'REJECTED' ? 'REPLACED' : 'CANCELLED';
      // The history adds an expiry by itself.
      if (!isExpired) told.push({ kind, quotationId: id, amount: total });
    }
    return told;
  }
}
