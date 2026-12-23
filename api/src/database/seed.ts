import { sql } from 'drizzle-orm';
import { addDays, countWorkingDays, isWorkingDay, splitByYear, yearOf } from '../domain/dates.js';
import type { LocalDate, RequestStatus } from '../domain/types.js';
import type { Clock } from '../platform/clock.js';
import { ConfigError } from '../platform/config.js';
import type { Database, Db } from './database.js';
import {
  decisions,
  entitlements,
  leaveRequests,
  leaveTypes,
  requestParts,
  teams,
  users,
} from './schema.js';

export interface SeedOptions {
  clock: Clock;
  password: string | undefined;
  hash: (password: string) => Promise<string>;
}

const TEAMS = [
  { name: 'Sewing Line 3', manager: { name: 'Kamal Hossain', email: 'kamal@acme.test' } },
  { name: 'Sewing Line 5', manager: { name: 'Farida Yasmin', email: 'farida@acme.test' } },
];
const EMPLOYEES = [
  { name: 'শিরিন আক্তার', email: 'shirin@acme.test', team: 'Sewing Line 3' },
  { name: 'রুবেল মিয়া', email: 'rubel@acme.test', team: 'Sewing Line 3' },
  { name: 'Shirin Akter', email: 'shirin.akter@acme.test', team: 'Sewing Line 5' },
  { name: 'Jamal Uddin', email: 'jamal@acme.test', team: 'Sewing Line 5' },
];
const YEARLY_DAYS = { Casual: 10, Sick: 14, Annual: 18 };

/** Loads the invented data once, all or nothing; an API that already has users is left alone. */
export async function seed(database: Database, options: SeedOptions): Promise<boolean> {
  const [anyone] = await database.db.select({ id: users.id }).from(users).limit(1);
  if (anyone) return false;
  if (!options.password) throw new ConfigError('SEED_USER_PASSWORD is needed to load seed data');
  const passwordHash = await options.hash(options.password);

  await database.db.transaction(async (tx) => {
    const now = options.clock.now();
    const people = await seedPeople(tx, passwordHash, now);
    const types = await seedLeaveTypes(tx, yearOf(options.clock.today()), now);
    await seedRequests(tx, people, types, options.clock);
  });
  return true;
}

type Ids = Map<string, number>;

async function seedPeople(tx: Db, passwordHash: string, createdAt: Date): Promise<Ids> {
  const common = { passwordHash, createdAt };
  const teamIds: Ids = new Map();
  const rows: (typeof users.$inferInsert)[] = [
    { ...common, name: 'Nasrin Sultana', email: 'nasrin@acme.test', role: 'hr_officer' },
  ];
  for (const team of TEAMS) {
    // A team and its manager point at each other, so the manager's id is reserved first; the
    // foreign key from team to manager is checked when the transaction ends.
    const result = (await tx.execute(
      sql`select nextval(pg_get_serial_sequence('users', 'id'))::int as id`,
    )) as { rows: { id: number }[] };
    const managerUserId = result.rows[0]!.id;
    const [saved] = await tx
      .insert(teams)
      .values({ name: team.name, managerUserId, createdAt })
      .returning({ id: teams.id });
    teamIds.set(team.name, saved!.id);
    rows.push({
      ...common,
      ...team.manager,
      id: managerUserId,
      role: 'line_manager',
      teamId: saved!.id,
    });
  }
  for (const { team, ...employee } of EMPLOYEES) {
    rows.push({ ...common, ...employee, role: 'employee', teamId: teamIds.get(team) });
  }
  const ids: Ids = new Map();
  for (const row of rows) {
    const [saved] = await tx.insert(users).values(row).returning({ id: users.id });
    ids.set(row.email, saved!.id);
  }
  return ids;
}

async function seedLeaveTypes(tx: Db, year: number, now: Date): Promise<Ids> {
  const ids: Ids = new Map();
  for (const [name, yearlyDays] of Object.entries(YEARLY_DAYS)) {
    const [saved] = await tx
      .insert(leaveTypes)
      .values({ name, createdAt: now })
      .returning({ id: leaveTypes.id });
    ids.set(name, saved!.id);
    await tx.insert(entitlements).values(
      [year, year + 1].map((y) => ({
        leaveTypeId: saved!.id,
        year: y,
        yearlyDays,
        updatedAt: now,
      })),
    );
  }
  return ids;
}

interface SeedRequest {
  email: string;
  type: keyof typeof YEARLY_DAYS;
  from: LocalDate;
  days: number;
  reason: string;
  status: RequestStatus;
  decision?: { by: string; comment?: string };
}

/** The next Sunday after a date. */
function sundayAfter(date: LocalDate): LocalDate {
  let day = addDays(date, 1);
  while (new Date(`${day}T00:00:00Z`).getUTCDay() !== 0) day = addDays(day, 1);
  return day;
}

/** The first run of so many working days in a row on or after a date. */
export function workingRun(from: LocalDate, days: number): { start: LocalDate; end: LocalDate } {
  let start = from;
  while (!isWorkingDay(start) || countWorkingDays(start, addDays(start, days - 1)) !== days) {
    start = addDays(start, 1);
  }
  return { start, end: addDays(start, days - 1) };
}

async function seedRequests(tx: Db, people: Ids, types: Ids, clock: Clock): Promise<void> {
  const today = clock.today();
  const nextSunday = sundayAfter(today);
  const requests: SeedRequest[] = [
    {
      email: 'shirin@acme.test',
      type: 'Casual',
      from: addDays(nextSunday, 7),
      days: 3,
      reason: 'বোনের বিয়ে',
      status: 'pending',
    },
    {
      email: 'jamal@acme.test',
      type: 'Annual',
      from: addDays(today, 21),
      days: 2,
      reason: 'Family visit',
      status: 'approved',
      decision: { by: 'farida@acme.test' },
    },
    {
      email: 'rubel@acme.test',
      type: 'Sick',
      from: addDays(nextSunday, 2),
      days: 1,
      reason: 'Doctor visit',
      status: 'rejected',
      decision: {
        by: 'kamal@acme.test',
        comment: 'Line target week; please choose another day',
      },
    },
    {
      email: 'kamal@acme.test',
      type: 'Casual',
      from: addDays(today, 28),
      days: 2,
      reason: 'Personal work',
      status: 'pending',
    },
  ];
  for (const request of requests) await seedRequest(tx, request, people, types, clock.now());
}

async function seedRequest(
  tx: Db,
  request: SeedRequest,
  people: Ids,
  types: Ids,
  now: Date,
): Promise<void> {
  const { start, end } = workingRun(request.from, request.days);
  const [saved] = await tx
    .insert(leaveRequests)
    .values({
      userId: people.get(request.email)!,
      leaveTypeId: types.get(request.type)!,
      startDate: start,
      endDate: end,
      workingDays: request.days,
      reason: request.reason,
      status: request.status,
      createdAt: now,
    })
    .returning({ id: leaveRequests.id });
  const leaveRequestId = saved!.id;
  await tx
    .insert(requestParts)
    .values(splitByYear(start, end).map((part) => ({ leaveRequestId, ...part })));
  if (request.decision) {
    await tx.insert(decisions).values({
      leaveRequestId,
      deciderUserId: people.get(request.decision.by)!,
      outcome: request.status as 'approved' | 'rejected',
      comment: request.decision.comment ?? null,
      decidedAt: now,
    });
  }
}
