import { sql } from 'drizzle-orm';
import {
  check,
  date,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
  type AnyPgColumn,
} from 'drizzle-orm/pg-core';
import type { RequestStatus, Role } from '../domain/types.js';

const id = () => integer().primaryKey().generatedByDefaultAsIdentity();
const instant = () => timestamp({ withTimezone: true, mode: 'date' });

export const teams = pgTable(
  'teams',
  {
    id: id(),
    name: varchar({ length: 50 }).notNull(),
    // Deferred in the migration, so the first team and its manager can be saved together.
    managerUserId: integer()
      .notNull()
      .references((): AnyPgColumn => users.id),
    createdAt: instant().notNull(),
  },
  (t) => [
    uniqueIndex('teams_name_unique').on(sql`lower(${t.name})`),
    uniqueIndex('teams_manager_unique').on(t.managerUserId),
  ],
);

export const users = pgTable(
  'users',
  {
    id: id(),
    name: varchar({ length: 100 }).notNull(),
    email: varchar({ length: 254 }).notNull(),
    passwordHash: text().notNull(),
    role: text().$type<Role>().notNull(),
    teamId: integer().references(() => teams.id),
    createdAt: instant().notNull(),
  },
  (t) => [
    uniqueIndex('users_email_unique').on(t.email),
    index('users_team_index').on(t.teamId),
    check('users_role_check', sql`${t.role} in ('employee', 'line_manager', 'hr_officer')`),
    check('users_team_check', sql`(${t.role} = 'hr_officer') = (${t.teamId} is null)`),
    check('users_email_check', sql`${t.email} = lower(${t.email})`),
  ],
);

export const leaveTypes = pgTable(
  'leave_types',
  { id: id(), name: varchar({ length: 50 }).notNull(), createdAt: instant().notNull() },
  (t) => [uniqueIndex('leave_types_name_unique').on(sql`lower(${t.name})`)],
);

export const entitlements = pgTable(
  'entitlements',
  {
    id: id(),
    leaveTypeId: integer()
      .notNull()
      .references(() => leaveTypes.id),
    year: integer().notNull(),
    yearlyDays: integer().notNull(),
    updatedAt: instant().notNull(),
  },
  (t) => [
    uniqueIndex('entitlements_type_year_unique').on(t.leaveTypeId, t.year),
    check('entitlements_days_check', sql`${t.yearlyDays} between 0 and 366`),
  ],
);

export const leaveRequests = pgTable(
  'leave_requests',
  {
    id: id(),
    userId: integer()
      .notNull()
      .references(() => users.id),
    leaveTypeId: integer()
      .notNull()
      .references(() => leaveTypes.id),
    startDate: date({ mode: 'string' }).notNull(),
    endDate: date({ mode: 'string' }).notNull(),
    workingDays: integer().notNull(),
    reason: varchar({ length: 500 }).notNull(),
    status: text().$type<RequestStatus>().notNull(),
    createdAt: instant().notNull(),
    cancelledAt: instant(),
  },
  (t) => [
    index('leave_requests_user_status_index').on(t.userId, t.status),
    index('leave_requests_user_dates_index').on(t.userId, t.startDate, t.endDate),
    check('leave_requests_dates_check', sql`${t.endDate} >= ${t.startDate}`),
    check('leave_requests_days_check', sql`${t.workingDays} >= 1`),
    check(
      'leave_requests_status_check',
      sql`${t.status} in ('pending', 'approved', 'rejected', 'cancelled')`,
    ),
  ],
);

export const requestParts = pgTable(
  'request_parts',
  {
    id: id(),
    leaveRequestId: integer()
      .notNull()
      .references(() => leaveRequests.id),
    year: integer().notNull(),
    workingDays: integer().notNull(),
  },
  (t) => [
    uniqueIndex('request_parts_request_year_unique').on(t.leaveRequestId, t.year),
    index('request_parts_year_index').on(t.year),
    check('request_parts_days_check', sql`${t.workingDays} >= 1`),
  ],
);

export const decisions = pgTable(
  'decisions',
  {
    id: id(),
    leaveRequestId: integer()
      .notNull()
      .references(() => leaveRequests.id),
    deciderUserId: integer()
      .notNull()
      .references(() => users.id),
    outcome: text().$type<'approved' | 'rejected'>().notNull(),
    comment: varchar({ length: 500 }),
    decidedAt: instant().notNull(),
  },
  (t) => [
    uniqueIndex('decisions_request_unique').on(t.leaveRequestId),
    check('decisions_outcome_check', sql`${t.outcome} in ('approved', 'rejected')`),
    check(
      'decisions_comment_check',
      sql`${t.outcome} = 'approved' or coalesce(length(trim(${t.comment})), 0) > 0`,
    ),
  ],
);
