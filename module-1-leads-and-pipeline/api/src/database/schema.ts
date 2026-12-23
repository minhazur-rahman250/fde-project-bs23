import { sql } from 'drizzle-orm';
import {
  bigint,
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
  type AnyPgColumn,
} from 'drizzle-orm/pg-core';
import { LOST_REASONS, ROLES, SOURCES, STEPS } from '../domain/types.js';

const time = () => timestamp({ withTimezone: true, precision: 3 });

/** The database repeats the fixed words of the business rules. */
const isOneOf = (column: AnyPgColumn, words: readonly string[]) =>
  sql`${column} in (${sql.raw(words.map((word) => `'${word}'`).join(', '))})`;

export const users = pgTable(
  'users',
  {
    id: uuid().primaryKey().defaultRandom(),
    name: text().notNull(),
    email: text().notNull().unique('users_email_unique'),
    passwordHash: text().notNull(),
    role: text({ enum: ROLES }).notNull(),
    createdAt: time().notNull(),
  },
  (t) => [
    check('users_role', isOneOf(t.role, ROLES)),
    check('users_email_lower_case', sql`${t.email} = lower(${t.email})`),
  ],
);

export const leads = pgTable(
  'leads',
  {
    id: uuid().primaryKey().defaultRandom(),
    name: text().notNull(),
    phone: text().notNull().unique('leads_phone_unique'),
    source: text({ enum: SOURCES }).notNull(),
    note: text(),
    amountTaka: bigint({ mode: 'number' }).notNull(),
    step: text({ enum: STEPS }).notNull().default('NEW'),
    lostReason: text({ enum: LOST_REASONS }),
    lostReasonText: text(),
    salespersonId: uuid()
      .notNull()
      .references(() => users.id),
    version: integer().notNull().default(1),
    cameInAt: time().notNull(),
    lastTouchedAt: time().notNull(),
  },
  (t) => [
    check('leads_phone_standard', sql`${t.phone} ~ '^01[3-9][0-9]{8}$'`),
    check('leads_source', isOneOf(t.source, SOURCES)),
    check('leads_amount', sql`${t.amountTaka} between 1 and 999999999`),
    check('leads_step', isOneOf(t.step, STEPS)),
    check('leads_lost_reason_known', isOneOf(t.lostReason, LOST_REASONS)),
    check('leads_lost_reason', sql`(${t.step} = 'LOST') = (${t.lostReason} is not null)`),
    check(
      'leads_lost_reason_text',
      sql`(${t.lostReason} is not distinct from 'OTHER') = (${t.lostReasonText} is not null)`,
    ),
    index('leads_salesperson_came_in').on(t.salespersonId, t.cameInAt.desc().nullsFirst()),
    index('leads_came_in').on(t.cameInAt.desc().nullsFirst()),
    index('leads_step_index').on(t.step),
  ],
);

export const historyEntries = pgTable(
  'history_entries',
  {
    id: uuid().primaryKey().defaultRandom(),
    leadId: uuid()
      .notNull()
      .references(() => leads.id),
    actorId: uuid()
      .notNull()
      .references(() => users.id),
    kind: text({ enum: ['STEP', 'HAND_OVER'] }).notNull(),
    fromStep: text({ enum: STEPS }),
    toStep: text({ enum: STEPS }),
    lostReason: text({ enum: LOST_REASONS }),
    lostReasonText: text(),
    fromSalespersonId: uuid().references(() => users.id),
    toSalespersonId: uuid().references(() => users.id),
    happenedAt: time().notNull(),
  },
  (t) => [
    check(
      'history_entries_kind',
      sql`(${t.kind} = 'STEP' and ${t.fromStep} is not null and ${t.toStep} is not null
          and ${t.fromSalespersonId} is null and ${t.toSalespersonId} is null)
        or (${t.kind} = 'HAND_OVER' and ${t.fromStep} is null and ${t.toStep} is null
          and ${t.fromSalespersonId} is not null and ${t.toSalespersonId} is not null)`,
    ),
    check(
      'history_entries_lost_reason',
      sql`(${t.toStep} is not distinct from 'LOST') = (${t.lostReason} is not null)`,
    ),
    index('history_entries_lead').on(t.leadId, t.happenedAt),
  ],
);
