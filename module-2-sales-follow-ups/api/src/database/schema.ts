import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from 'drizzle-orm/pg-core';
import {
  CALL_KINDS,
  CALL_STATES,
  HISTORY_KINDS,
  ROLES,
  type FieldChange,
} from '../domain/types.js';

const time = () => timestamp({ withTimezone: true, precision: 3 });
const userId = () => uuid().references(() => users.id);

/** The database repeats the fixed words of the business rules. */
const isOneOf = (column: AnyPgColumn, words: readonly string[]) =>
  sql`${column} in (${sql.raw(words.map((word) => `'${word}'`).join(', '))})`;

export const EMAIL_UNIQUE = 'users_email_unique';
export const ONE_CALL_AT_A_TIME = 'calls_one_at_a_time';

export const users = pgTable(
  'users',
  {
    id: uuid().primaryKey().defaultRandom(),
    name: text().notNull(),
    email: text().notNull().unique(EMAIL_UNIQUE),
    passwordHash: text().notNull(),
    role: text({ enum: ROLES }).notNull(),
    active: boolean().notNull().default(true),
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

export const leads = pgTable(
  'leads',
  {
    id: uuid().primaryKey().defaultRandom(),
    name: text().notNull(),
    phone: text().notNull(),
    note: text().notNull(),
    salespersonId: userId().notNull(),
    version: integer().notNull().default(1),
    createdAt: time().notNull(),
  },
  (t) => [
    check('leads_phone', sql`${t.phone} ~ '^0[0-9]{8,10}$'`),
    index('leads_salesperson').on(t.salespersonId, t.createdAt.desc().nullsFirst()),
    index('leads_created').on(t.createdAt.desc().nullsFirst()),
  ],
);

export const calls = pgTable(
  'calls',
  {
    id: uuid().primaryKey().defaultRandom(),
    leadId: uuid()
      .notNull()
      .references(() => leads.id),
    /** The lead's salesperson while planned; afterwards, who finished it. */
    salespersonId: userId().notNull(),
    kind: text({ enum: CALL_KINDS }).notNull(),
    dueAt: time().notNull(),
    note: text().notNull(),
    state: text({ enum: CALL_STATES }).notNull().default('PLANNED'),
    /** What happened, or why it was cancelled. */
    outcome: text(),
    finishedAt: time(),
  },
  (t) => [
    check('calls_kind', isOneOf(t.kind, CALL_KINDS)),
    check('calls_state', isOneOf(t.state, CALL_STATES)),
    check('calls_whole_minute', sql`date_trunc('minute', ${t.dueAt}) = ${t.dueAt}`),
    check(
      'calls_finished',
      sql`(${t.state} <> 'PLANNED') = (${t.outcome} is not null)
        and (${t.state} <> 'PLANNED') = (${t.finishedAt} is not null)`,
    ),
    uniqueIndex(ONE_CALL_AT_A_TIME)
      .on(t.salespersonId, t.dueAt)
      .where(sql`${t.state} = 'PLANNED'`),
    index('calls_finished_by').on(t.salespersonId, t.finishedAt),
    index('calls_due')
      .on(t.dueAt)
      .where(sql`${t.state} = 'PLANNED'`),
    index('calls_lead').on(t.leadId),
  ],
);

export const historyEntries = pgTable(
  'history_entries',
  {
    /** Counts up, so that events of the same moment keep their order. */
    id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
    leadId: uuid()
      .notNull()
      .references(() => leads.id),
    actorId: userId().notNull(),
    kind: text({ enum: HISTORY_KINDS }).notNull(),
    callId: uuid().references(() => calls.id),
    callKind: text({ enum: CALL_KINDS }),
    dueAt: time(),
    oldDueAt: time(),
    words: text(),
    changes: jsonb().$type<FieldChange[]>(),
    fromSalespersonId: userId(),
    toSalespersonId: userId(),
    happenedAt: time().notNull(),
  },
  (t) => [
    check('history_entries_kind', isOneOf(t.kind, HISTORY_KINDS)),
    check(
      'history_entries_call',
      sql`(${t.kind} like 'CALL%') = (${t.callId} is not null and ${t.callKind} is not null
        and ${t.dueAt} is not null and ${t.words} is not null)`,
    ),
    check('history_entries_move', sql`(${t.kind} = 'CALL_MOVED') = (${t.oldDueAt} is not null)`),
    check(
      'history_entries_hand_over',
      sql`(${t.kind} = 'HANDED_OVER')
        = (${t.fromSalespersonId} is not null and ${t.toSalespersonId} is not null)`,
    ),
    index('history_entries_lead').on(t.leadId, t.id),
  ],
);
