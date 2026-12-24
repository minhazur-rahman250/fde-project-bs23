import { Injectable } from '@nestjs/common';
import { fieldError, Refusal, wrongField } from '../common/errors.js';
import type { Paging } from '../common/paging.js';
import { SecurityLog } from '../common/security-log.js';
import type { Db } from '../database/database.js';
import { DealsRepository, type DealRow } from '../database/deals.repository.js';
import { ProductsRepository, type ProductRow } from '../database/products.repository.js';
import {
  QuotationsRepository,
  type Line,
  type QuotationWithLines,
} from '../database/quotations.repository.js';
import { lastMoment, refusal, totalOf, type Step } from '../domain/quotations.js';
import type { Caller, FieldChange } from '../domain/types.js';
import type { OpenDealView } from '../deals/deal.view.js';
import { DealsService, type Told } from '../deals/deals.service.js';
import type { LineBody, NewQuotationBody } from './quotation.bodies.js';
import type { MadeView } from './made.view.js';
import type { WaitingPageView } from './quotation.view.js';

interface Work {
  tx: Db;
  deal: DealRow;
  quotation: QuotationWithLines;
  now: Date;
}

const isOpenDraft = ({ status }: QuotationWithLines) => status === 'DRAFT' || status === 'WAITING';
const isSame = (a: Line[], b: Line[]) =>
  a.length === b.length &&
  a.every((line, i) => line.productId === b[i]!.productId && line.quantity === b[i]!.quantity);

/** Each product whose quantity is different, as "from" and "to"; 0 when it was not there. */
function quantityChanges(before: Line[], after: Line[]): FieldChange[] {
  const quantityIn = (lines: Line[], id: string) =>
    lines.find(({ productId }) => productId === id)?.quantity ?? 0;
  const added = after.filter(({ productId }) => quantityIn(before, productId) === 0);
  return [...before, ...added].flatMap(({ productId, name }) => {
    const [from, to] = [quantityIn(before, productId), quantityIn(after, productId)];
    return from === to ? [] : [{ field: name, from: String(from), to: String(to) }];
  });
}

/** The fields have been checked before any of these methods runs. */
@Injectable()
export class QuotationsService {
  private readonly security = new SecurityLog();

  constructor(
    private readonly deals: DealsService,
    private readonly dealRows: DealsRepository,
    private readonly quotations: QuotationsRepository,
    private readonly products: ProductsRepository,
  ) {}

  async waiting({ page, pageSize }: Paging): Promise<WaitingPageView> {
    const { items, total } = await this.quotations.waiting({ page, pageSize });
    return { items, page, pageSize, total };
  }

  /** Makes the next version of a deal, from lines or from an earlier version. */
  async make(caller: Caller, dealId: string, body: NewQuotationBody): Promise<MadeView> {
    let source: Line[] = [];
    let lines: Line[] = [];
    const deal = await this.deals.inOpenDeal(caller, dealId, async (tx, _deal, now) => {
      const versions = await this.quotations.ofDeal(dealId, tx);
      if (versions.some(isOpenDraft)) throw new Refusal('DRAFT_EXISTS');
      if (body.fromQuotationId) {
        const from = versions.find(({ id }) => id === body.fromQuotationId);
        if (!from) throw wrongField('fromQuotationId', 'NOT_VALID');
        source = from.lines;
        lines = await this.linesLeft(tx, source);
      } else {
        lines = await this.newLines(tx, body.lines!);
      }
      const total = totalOf(lines);
      const number = (versions[0]?.number ?? 0) + 1;
      const id = await this.quotations.insert(tx, { dealId, number, total, createdAt: now });
      await this.quotations.addLines(tx, id, lines);
      return [{ kind: 'QUOTATION_MADE', quotationId: id, amount: total }];
    });
    const isLeft = ({ productId }: Line) => lines.some((line) => line.productId === productId);
    return {
      deal,
      leftOut: source.filter((line) => !isLeft(line)).map(({ name }) => name),
      earlierPrices: source.filter(isLeft).map(({ productId, price }) => ({ productId, price })),
    };
  }

  change(caller: Caller, id: string, wanted: LineBody[], seen: number): Promise<OpenDealView> {
    return this.step(caller, id, 'CHANGE', seen, async ({ tx, quotation }) => {
      const lines = await this.newLines(tx, wanted, quotation.lines);
      if (isSame(quotation.lines, lines)) return [];
      const total = totalOf(lines);
      // The director approved exactly the earlier content (BR-09).
      const unapproved = { approvedBy: null, approvedAt: null };
      await this.quotations.replaceLines(tx, id, lines, { total, ...unapproved });
      const changes = quantityChanges(quotation.lines, lines);
      return [{ kind: 'QUOTATION_CHANGED', quotationId: id, amount: total, changes }];
    });
  }

  ask(caller: Caller, id: string, seen: number): Promise<OpenDealView> {
    return this.step(caller, id, 'ASK', seen, async ({ tx, quotation, now }) => {
      const changes = { status: 'WAITING', askedAt: now, directorComment: null } as const;
      await this.quotations.update(tx, id, changes);
      return [{ kind: 'APPROVAL_ASKED', quotationId: id, amount: quotation.total }];
    });
  }

  takeBack(caller: Caller, id: string): Promise<OpenDealView> {
    return this.step(caller, id, 'TAKE_BACK', null, async ({ tx, quotation }) => {
      await this.quotations.update(tx, id, { status: 'DRAFT', askedAt: null });
      return [{ kind: 'TAKEN_BACK', quotationId: id, amount: quotation.total }];
    });
  }

  async approve(caller: Caller, id: string, seen: number): Promise<OpenDealView> {
    const deal = await this.step(caller, id, 'APPROVE', seen, async ({ tx, quotation, now }) => {
      const approved = { approvedBy: caller.id, approvedAt: now };
      await this.quotations.update(tx, id, { status: 'DRAFT', askedAt: null, ...approved });
      return [{ kind: 'APPROVED', quotationId: id, amount: quotation.total }];
    });
    this.security.record('QUOTATION_APPROVED', caller.id, id);
    return deal;
  }

  sendBack(caller: Caller, id: string, seen: number, comment: string): Promise<OpenDealView> {
    return this.step(caller, id, 'SEND_BACK', seen, async ({ tx, quotation }) => {
      const changes = { status: 'DRAFT', askedAt: null, directorComment: comment } as const;
      await this.quotations.update(tx, id, changes);
      const { total } = quotation;
      return [{ kind: 'SENT_BACK', quotationId: id, amount: total, words: comment }];
    });
  }

  send(caller: Caller, id: string, seen: number): Promise<OpenDealView> {
    return this.step(caller, id, 'SEND', seen, async ({ tx, deal, quotation, now }) => {
      const replaced = await this.deals.closeOthers(tx, deal.id, 'REJECTED', now, id);
      const dates = { sentAt: now, validUntil: lastMoment(now) };
      await this.quotations.update(tx, id, { status: 'SENT', ...dates });
      if (deal.stage === 'NEW') await this.dealRows.update(tx, deal.id, { stage: 'QUOTED' });
      return [{ kind: 'SENT', quotationId: id, amount: quotation.total }, ...replaced];
    });
  }

  /** All of it is saved, or nothing (BR-03, BR-12). */
  accept(caller: Caller, id: string): Promise<OpenDealView> {
    return this.step(caller, id, 'ACCEPT', null, async ({ tx, deal, quotation, now }) => {
      const cancelled = await this.deals.closeOthers(tx, deal.id, 'CANCELLED', now, id);
      await this.quotations.update(tx, id, { status: 'ACCEPTED', closedAt: now });
      const won = { stage: 'WON', acceptedQuotationId: id, closedAt: now } as const;
      await this.dealRows.update(tx, deal.id, won);
      const amount = quotation.total;
      const accepted: Told = { kind: 'ACCEPTED', quotationId: id, amount };
      return [accepted, ...cancelled, { kind: 'DEAL_WON', amount }];
    });
  }

  reject(caller: Caller, id: string): Promise<OpenDealView> {
    return this.step(caller, id, 'REJECT', null, async ({ tx, quotation, now }) => {
      await this.quotations.update(tx, id, { status: 'REJECTED', closedAt: now });
      return [{ kind: 'REJECTED', quotationId: id, amount: quotation.total }];
    });
  }

  /** Holds the deal, and refuses a step that is not possible or that was decided on old content. */
  private async step(
    caller: Caller,
    id: string,
    step: Step,
    seen: number | null,
    work: (about: Work) => Promise<Told[]>,
  ): Promise<OpenDealView> {
    const found = await this.quotations.findVisible(caller, id);
    if (!found) throw new Refusal('NOT_FOUND');
    return this.deals.inOpenDeal(caller, found.dealId, async (tx, deal, now) => {
      // Read again, because it may have changed before the deal was held.
      const versions = await this.quotations.ofDeal(deal.id, tx);
      const quotation = versions.find((version) => version.id === id)!;
      const problem = refusal(step, quotation, now);
      if (problem) throw new Refusal(problem);
      if (seen !== null && seen !== quotation.version) throw new Refusal('QUOTATION_CHANGED');
      return work({ tx, deal, quotation, now });
    });
  }

  /** Products that were in the draft keep their price; new ones get today's (BR-06). */
  private async newLines(tx: Db, wanted: LineBody[], present: Line[] = []): Promise<Line[]> {
    const kept = new Map(present.map((line) => [line.productId, line]));
    const listed = await this.listed(
      tx,
      wanted.map(({ productId }) => productId),
    );
    const isFine = ({ productId }: LineBody) => kept.has(productId) || listed.has(productId);
    const errors = wanted.flatMap((line, index) =>
      isFine(line) ? [] : [fieldError(`lines.${index}.productId`, 'NOT_ON_LIST')],
    );
    if (errors.length > 0) throw new Refusal('INVALID_FIELDS', { fields: errors });
    return wanted.map(({ productId, quantity }) => {
      const { name, price } = kept.get(productId) ?? listed.get(productId)!;
      return { productId, name, price, quantity };
    });
  }

  /** The lines of an earlier version whose products are still on the list, at today's prices. */
  private async linesLeft(tx: Db, earlier: Line[]): Promise<Line[]> {
    const listed = await this.listed(
      tx,
      earlier.map(({ productId }) => productId),
    );
    const lines = earlier.flatMap(({ productId, quantity }) => {
      const product = listed.get(productId);
      return product ? [{ productId, name: product.name, price: product.price, quantity }] : [];
    });
    if (lines.length === 0) throw new Refusal('NOTHING_LEFT');
    return lines;
  }

  private async listed(tx: Db, ids: string[]): Promise<Map<string, ProductRow>> {
    const found = await this.products.findMany(tx, ids);
    return new Map(found.filter(({ listed }) => listed).map((product) => [product.id, product]));
  }
}
