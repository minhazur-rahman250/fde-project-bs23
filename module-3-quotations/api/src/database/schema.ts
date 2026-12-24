import { sql, type SQL } from 'drizzle-orm';
import {
  bigint,
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from 'drizzle-orm/pg-core';
import { APPROVAL_LIMIT } from '../domain/quotations.js';
import {
  QUOTATION_STATUSES,
  ROLES,
  SAVED_KINDS,
  STAGES,
  type FieldChange,
} from '../domain/types.js';

const time = () => timestamp({ withTimezone: true, precision: 3 });
/** Whole taka. */
const taka = () => bigint({ mode: 'number' });
const userId = () => uuid().references(() => users.id);
const countingId = () => bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity();

/** The database repeats the fixed words of the business rules. */
const isOneOf = (column: AnyPgColumn, words: readonly string[]) =>
  sql`${column} in (${sql.raw(words.map((word) => `'${word}'`).join(', '))})`;

export const PRODUCT_NAME_UNIQUE = 'products_name_unique';

export const users = pgTable(
  'users',
  {
    id: uuid().primaryKey().defaultRandom(),
    name: text().notNull(),
    email: text().notNull().unique('users_email_unique'),
    passwordHash: text().notNull(),
    role: text({ enum: ROLES }).notNull(),
    /** Encrypted; see auth/two-step.ts. */
    twoStepKey: text(),
    twoStepOn: boolean().notNull().default(false),
    /** The last 30 seconds whose code was used, so that a code works once. */
    twoStepLast: bigint({ mode: 'number' }).notNull().default(0),
    createdAt: time().notNull(),
  },
  (t) => [
    check('users_role', isOneOf(t.role, ROLES)),
    check('users_email_lower_case', sql`${t.email} = lower(${t.email})`),
    check('users_two_step', sql`not ${t.twoStepOn} or ${t.twoStepKey} is not null`),
  ],
);

export const sessions = pgTable(
  'sessions',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: userId().notNull(),
    createdAt: time().notNull(),
    expiresAt: time().notNull(),
    endedAt: time(),
  },
  (t) => [index('sessions_user').on(t.userId)],
);

/** One Unicode form for all, because changing it in every search takes most of the time. */
const isNfc = (column: AnyPgColumn): SQL => sql`${column} is nfc normalized`;

export const products = pgTable(
  'products',
  {
    id: uuid().primaryKey().defaultRandom(),
    name: text().notNull(),
    price: taka().notNull(),
    /** Whether it can be chosen for a quotation. */
    listed: boolean().notNull().default(true),
    version: integer().notNull().default(1),
    createdAt: time().notNull(),
  },
  (t) => [
    check('products_name', isNfc(t.name)),
    check('products_price', sql`${t.price} > 0`),
    uniqueIndex(PRODUCT_NAME_UNIQUE).on(sql`lower(normalize(${t.name}, NFC))`),
  ],
);

/** How a product was after each change. */
export const productChanges = pgTable(
  'product_changes',
  {
    id: countingId(),
    productId: uuid()
      .notNull()
      .references(() => products.id),
    actorId: userId().notNull(),
    name: text().notNull(),
    price: taka().notNull(),
    listed: boolean().notNull(),
    happenedAt: time().notNull(),
  },
  (t) => [index('product_changes_product').on(t.productId, t.id)],
);

export const deals = pgTable(
  'deals',
  {
    id: uuid().primaryKey().defaultRandom(),
    customer: text().notNull(),
    phone: text().notNull(),
    note: text().notNull(),
    expectedAmount: taka().notNull(),
    salespersonId: userId().notNull(),
    stage: text({ enum: STAGES }).notNull().default('NEW'),
    lostReason: text(),
    acceptedQuotationId: uuid().references((): AnyPgColumn => quotations.id),
    closedAt: time(),
    /** Goes up with every correction. */
    version: integer().notNull().default(1),
    createdAt: time().notNull(),
  },
  (t) => [
    check('deals_customer', isNfc(t.customer)),
    check('deals_phone', sql`${t.phone} ~ '^0[0-9]{8,10}$'`),
    check('deals_expected_amount', sql`${t.expectedAmount} > 0`),
    check('deals_stage', isOneOf(t.stage, STAGES)),
    check('deals_won', sql`(${t.stage} = 'WON') = (${t.acceptedQuotationId} is not null)`),
    check('deals_lost', sql`(${t.stage} = 'LOST') = (${t.lostReason} is not null)`),
    check('deals_closed', sql`(${t.stage} in ('WON', 'LOST')) = (${t.closedAt} is not null)`),
    index('deals_salesperson').on(t.salespersonId, t.createdAt.desc().nullsFirst()),
    index('deals_created').on(t.createdAt.desc().nullsFirst()),
    index('deals_won_at')
      .on(t.closedAt)
      .where(sql`${t.stage} = 'WON'`),
  ],
);

export const quotations = pgTable(
  'quotations',
  {
    id: uuid().primaryKey().defaultRandom(),
    dealId: uuid()
      .notNull()
      .references(() => deals.id),
    /** Counts from 1 in each deal. */
    number: integer().notNull(),
    status: text({ enum: QUOTATION_STATUSES }).notNull().default('DRAFT'),
    total: taka().notNull(),
    /** Goes up with every change of the lines. */
    version: integer().notNull().default(1),
    /** Set only while it waits. */
    askedAt: time(),
    approvedBy: userId(),
    approvedAt: time(),
    directorComment: text(),
    sentAt: time(),
    validUntil: time(),
    closedAt: time(),
    createdAt: time().notNull(),
  },
  (t) => [
    check('quotations_status', isOneOf(t.status, QUOTATION_STATUSES)),
    check('quotations_total', sql`${t.total} > 0`),
    check('quotations_waiting', sql`(${t.status} = 'WAITING') = (${t.askedAt} is not null)`),
    check('quotations_approved', sql`(${t.approvedBy} is null) = (${t.approvedAt} is null)`),
    check(
      'quotations_approval_needed',
      sql`${t.status} not in ('SENT', 'ACCEPTED') or ${t.approvedAt} is not null
        or ${t.total} <= ${sql.raw(String(APPROVAL_LIMIT))}`,
    ),
    check(
      'quotations_sent',
      sql`(${t.sentAt} is null) = (${t.validUntil} is null) and case
        when ${t.status} in ('DRAFT', 'WAITING') then ${t.sentAt} is null
        when ${t.status} = 'CANCELLED' then true
        else ${t.sentAt} is not null end`,
    ),
    check(
      'quotations_closed',
      sql`(${t.status} in ('DRAFT', 'WAITING', 'SENT')) = (${t.closedAt} is null)`,
    ),
    unique('quotations_number').on(t.dealId, t.number),
    uniqueIndex('quotations_one_open')
      .on(t.dealId)
      .where(sql`${t.status} in ('DRAFT', 'WAITING')`),
    uniqueIndex('quotations_one_sent')
      .on(t.dealId)
      .where(sql`${t.status} = 'SENT'`),
    uniqueIndex('quotations_one_accepted')
      .on(t.dealId)
      .where(sql`${t.status} = 'ACCEPTED'`),
    index('quotations_sent_at').on(t.sentAt),
    index('quotations_asked_at')
      .on(t.askedAt)
      .where(sql`${t.status} = 'WAITING'`),
  ],
);

/** The name and price are copies, so that a later price list cannot change them (BR-06). */
export const quotationLines = pgTable(
  'quotation_lines',
  {
    quotationId: uuid()
      .notNull()
      .references(() => quotations.id),
    position: integer().notNull(),
    productId: uuid()
      .notNull()
      .references(() => products.id),
    name: text().notNull(),
    price: taka().notNull(),
    quantity: integer().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.quotationId, t.position] }),
    unique('quotation_lines_product_once').on(t.quotationId, t.productId),
    check('quotation_lines_price', sql`${t.price} > 0`),
    check('quotation_lines_quantity', sql`${t.quantity} > 0`),
  ],
);

export const historyEntries = pgTable(
  'history_entries',
  {
    /** Counts up, so that events of the same moment keep their order. */
    id: countingId(),
    dealId: uuid()
      .notNull()
      .references(() => deals.id),
    quotationId: uuid().references(() => quotations.id),
    actorId: userId().notNull(),
    kind: text({ enum: SAVED_KINDS }).notNull(),
    amount: taka(),
    words: text(),
    changes: jsonb().$type<FieldChange[]>(),
    happenedAt: time().notNull(),
  },
  (t) => [
    check('history_entries_kind', isOneOf(t.kind, SAVED_KINDS)),
    check(
      'history_entries_quotation',
      sql`(${t.kind} like 'DEAL%') = (${t.quotationId} is null)
        and (${t.quotationId} is null or ${t.amount} is not null)`,
    ),
    index('history_entries_deal').on(t.dealId, t.id),
  ],
);
