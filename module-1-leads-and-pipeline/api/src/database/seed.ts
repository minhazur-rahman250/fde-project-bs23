import type { LostReason, Role, Source, Step } from '../domain/types.js';
import type { Database, Db } from './database.js';
import { historyEntries, leads, users } from './schema.js';

/** Invented people; they all get the password in SEED_USER_PASSWORD. */
const PEOPLE: { name: string; email: string; role: Role }[] = [
  { name: 'Farhana', email: 'farhana@acme.test', role: 'OWNER' },
  { name: 'Karim', email: 'karim@acme.test', role: 'SALESPERSON' },
  { name: 'Sumi', email: 'sumi@acme.test', role: 'SALESPERSON' },
];

interface SeedLead {
  name: string;
  phone: string;
  source: Source;
  note?: string;
  amount: number;
  salesperson: 'Karim' | 'Sumi';
  /** Days before the first start on which it came in and moved. */
  cameIn: number;
  moves?: { step: Step; daysAgo: number; reason?: LostReason; text?: string }[];
}

const LEADS: SeedLead[] = [
  {
    name: 'Rina',
    phone: '01711000000',
    source: 'FACEBOOK',
    note: 'Wedding stage and two gates',
    amount: 50000,
    salesperson: 'Karim',
    cameIn: 12,
    moves: [{ step: 'PROPOSAL_SENT', daysAgo: 9 }],
  },
  {
    name: 'Hasan',
    phone: '01822000000',
    source: 'PHONE',
    amount: 40000,
    salesperson: 'Karim',
    cameIn: 1,
  },
  {
    name: 'নাসরিন',
    phone: '01933000000',
    source: 'WEBSITE',
    note: 'গায়ে হলুদের ফুল',
    amount: 20000,
    salesperson: 'Sumi',
    cameIn: 2,
  },
  {
    name: 'Tania',
    phone: '01644000000',
    source: 'PHONE',
    amount: 75000,
    salesperson: 'Sumi',
    cameIn: 20,
    moves: [
      { step: 'PROPOSAL_SENT', daysAgo: 18 },
      { step: 'WON', daysAgo: 15 },
    ],
  },
  {
    name: 'Jamal',
    phone: '01555000000',
    source: 'FACEBOOK',
    amount: 30000,
    salesperson: 'Karim',
    cameIn: 16,
    moves: [{ step: 'LOST', daysAgo: 14, reason: 'TOO_EXPENSIVE' }],
  },
];

const DAY = 24 * 60 * 60 * 1000;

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

async function addLead(tx: Db, lead: SeedLead, salespersonId: string, now: Date): Promise<void> {
  const daysAgo = (days: number) => new Date(now.getTime() - days * DAY);
  const { name, phone, source, note, amount, cameIn, moves = [] } = lead;
  const last = moves.at(-1);
  const [saved] = await tx
    .insert(leads)
    .values({
      name,
      phone,
      source,
      note,
      amountTaka: amount,
      salespersonId,
      step: last?.step ?? 'NEW',
      lostReason: last?.reason,
      lostReasonText: last?.text,
      version: moves.length + 1,
      cameInAt: daysAgo(cameIn),
      lastTouchedAt: daysAgo(last?.daysAgo ?? cameIn),
    })
    .returning({ id: leads.id });
  let fromStep: Step = 'NEW';
  for (const move of moves) {
    await tx.insert(historyEntries).values({
      leadId: saved!.id,
      actorId: salespersonId,
      kind: 'STEP',
      fromStep,
      toStep: move.step,
      lostReason: move.reason,
      lostReasonText: move.text,
      happenedAt: daysAgo(move.daysAgo),
    });
    fromStep = move.step;
  }
}
