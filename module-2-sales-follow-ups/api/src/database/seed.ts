import { DAY, startOfDay, toDhaka, fromDhaka } from '../domain/dhaka.js';
import type { CallKind, Role } from '../domain/types.js';
import type { Database, Db } from './database.js';
import type { NewHistoryEntry } from './history.repository.js';
import { calls, historyEntries, leads, users } from './schema.js';

type Seller = 'Jamil' | 'Sumi';

/** Invented people; they all get the password in SEED_USER_PASSWORD. */
const PEOPLE: { name: string; email: string; role: Role }[] = [
  { name: 'Rahim', email: 'rahim@acme.test', role: 'MANAGER' },
  { name: 'Jamil', email: 'jamil@acme.test', role: 'SALESPERSON' },
  { name: 'Sumi', email: 'sumi@acme.test', role: 'SALESPERSON' },
];

interface SeedCall {
  kind?: CallKind;
  /** Days from today, and the Dhaka time. */
  day: number;
  time: string;
  note: string;
  done?: string;
}

interface SeedLead {
  name: string;
  phone: string;
  note: string;
  salesperson: Seller;
  calls: SeedCall[];
}

/** Invented customers of a T-shirt shop. */
const LEADS: SeedLead[] = [
  {
    name: 'Green Field School',
    phone: '01711000000',
    note: '150 shirts for the sports day',
    salesperson: 'Sumi',
    calls: [
      { day: -3, time: '15:00', note: 'Ask how many shirts', done: 'They want 100 M and 50 L.' },
      { day: 1, time: '11:00', note: 'About sizes and the colour' },
    ],
  },
  {
    name: 'আদর্শ ক্রিকেট ক্লাব',
    phone: '01822000000',
    note: 'নাম ও নম্বরসহ ৩০টি জার্সি',
    salesperson: 'Sumi',
    calls: [{ day: 0, time: '16:30', note: 'নকশা নিয়ে কথা বলা' }],
  },
  {
    name: 'Lake View Office',
    phone: '029988776',
    note: '40 polo shirts with a logo',
    salesperson: 'Jamil',
    calls: [
      { day: -2, time: '10:00', note: 'Send the price again' },
      { kind: 'MEETING', day: 2, time: '14:00', note: 'Take the sample shirts' },
    ],
  },
  {
    name: 'Rina Boutique',
    phone: '01933000000',
    note: 'Plain white shirts every month',
    salesperson: 'Jamil',
    calls: [
      { day: -1, time: '12:00', note: 'Ask about the monthly order' },
      { day: 0, time: '17:00', note: 'Confirm the first delivery' },
    ],
  },
  {
    name: 'Tania Rahman',
    phone: '01644000000',
    note: '12 shirts for a family picnic',
    salesperson: 'Jamil',
    calls: [],
  },
];

/** Fills an empty database. Does nothing, and says so, when there are users already. */
export function seedDatabase(
  database: Database,
  now: Date,
  hashPassword: () => Promise<string>,
): Promise<boolean> {
  return database.transaction(async (tx) => {
    const [existing] = await tx.select({ id: users.id }).from(users).limit(1);
    if (existing) return false;
    const passwordHash = await hashPassword();
    const people = await tx
      .insert(users)
      .values(PEOPLE.map((person) => ({ ...person, passwordHash, createdAt: now })))
      .returning({ id: users.id, name: users.name });
    const ids = new Map(people.map(({ id, name }) => [name, id]));
    for (const lead of LEADS) await addLead(tx, lead, ids.get(lead.salesperson)!, now);
    return true;
  });
}

const onDay = (now: Date, days: number, time: string): Date =>
  fromDhaka(toDhaka(new Date(startOfDay(now).getTime() + days * DAY)).date, time)!;

async function addLead(tx: Db, lead: SeedLead, actorId: string, now: Date): Promise<void> {
  const { name, phone, note } = lead;
  const createdAt = onDay(now, -5, '09:30');
  const [saved] = await tx
    .insert(leads)
    .values({ name, phone, note, salespersonId: actorId, createdAt })
    .returning({ id: leads.id });
  const entry = { leadId: saved!.id, actorId };
  const story: NewHistoryEntry[] = [{ ...entry, kind: 'LEAD_SAVED', happenedAt: createdAt }];
  for (const planned of lead.calls) story.push(...(await addCall(tx, planned, entry, now)));
  // Entries are numbered as they are saved, so the oldest goes first.
  story.sort((a, b) => a.happenedAt.getTime() - b.happenedAt.getTime());
  await tx.insert(historyEntries).values(story);
}

async function addCall(
  tx: Db,
  { kind = 'CALL', day, time, note, done }: SeedCall,
  entry: { leadId: string; actorId: string },
  now: Date,
): Promise<NewHistoryEntry[]> {
  const dueAt = onDay(now, day, time);
  const [saved] = await tx
    .insert(calls)
    .values({
      leadId: entry.leadId,
      salespersonId: entry.actorId,
      kind,
      dueAt,
      note,
      ...(done && { state: 'DONE' as const, outcome: done, finishedAt: dueAt }),
    })
    .returning({ id: calls.id });
  const about = { ...entry, callId: saved!.id, callKind: kind, dueAt };
  const planned: NewHistoryEntry = {
    ...about,
    kind: 'CALL_PLANNED',
    words: note,
    happenedAt: onDay(now, -4, '10:00'),
  };
  return done
    ? [planned, { ...about, kind: 'CALL_DONE', words: done, happenedAt: dueAt }]
    : [planned];
}
