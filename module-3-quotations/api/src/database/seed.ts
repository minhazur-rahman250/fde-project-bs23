import { eq } from 'drizzle-orm';
import { DAY, startOfDay } from '../domain/dhaka.js';
import { lastMoment, totalOf } from '../domain/quotations.js';
import type { QuotationStatus, Role } from '../domain/types.js';
import type { Database, Db } from './database.js';
import type { NewHistoryEntry } from './history.repository.js';
import type { Line } from './quotations.repository.js';
import {
  deals,
  historyEntries,
  productChanges,
  products,
  quotationLines,
  quotations,
  users,
} from './schema.js';

type Seller = 'Mitu' | 'Rafiq';

/** Invented people; they all get the password in SEED_USER_PASSWORD. */
const PEOPLE: { name: string; email: string; role: Role }[] = [
  { name: 'Farida', email: 'farida@acme.test', role: 'DIRECTOR' },
  { name: 'Rafiq', email: 'rafiq@acme.test', role: 'SALESPERSON' },
  { name: 'Mitu', email: 'mitu@acme.test', role: 'SALESPERSON' },
];

const PRICES = {
  Sofa: 60_000,
  'Small sofa': 45_000,
  Cushion: 1_500,
  'Dining set': 1_20_000,
  Armchair: 22_000,
  'কাঠের আলমারি': 38_000,
};
type ProductName = keyof typeof PRICES;

/** Every number is a day, counted from today: -1 is yesterday. */
interface SeedQuotation {
  lines: [ProductName, quantity: number][];
  made: number;
  asked?: number;
  approved?: number;
  sent?: number;
  accepted?: number;
  rejected?: number;
}

interface SeedDeal {
  customer: string;
  phone: string;
  note: string;
  expectedAmount: number;
  salesperson: Seller;
  saved: number;
  versions: SeedQuotation[];
  lost?: { day: number; reason: string };
}

/** Invented customers of a furniture shop, one or more for each stage. */
const DEALS: SeedDeal[] = [
  {
    customer: 'Mr Kabir',
    phone: '01555000000',
    note: 'A dining set for eight people',
    expectedAmount: 1_30_000,
    salesperson: 'Rafiq',
    saved: -44,
    versions: [
      {
        lines: [['Dining set', 1]],
        made: -43,
        asked: -43,
        approved: -42,
        sent: -41,
        accepted: -38,
      },
    ],
  },
  {
    customer: 'Lake View Hotel',
    phone: '029988776',
    note: 'Two armchairs for the lobby',
    expectedAmount: 50_000,
    salesperson: 'Mitu',
    saved: -22,
    versions: [{ lines: [['Armchair', 2]], made: -21, sent: -20 }],
  },
  {
    customer: 'Nila Karim',
    phone: '01933000000',
    note: 'A small sofa for a flat',
    expectedAmount: 40_000,
    salesperson: 'Rafiq',
    saved: -15,
    versions: [{ lines: [['Small sofa', 1]], made: -14, sent: -14, rejected: -12 }],
    lost: { day: -11, reason: 'Bought elsewhere' },
  },
  {
    customer: 'Mr Hasan',
    phone: '01711000000',
    note: 'A sofa set for the living room',
    expectedAmount: 80_000,
    salesperson: 'Rafiq',
    saved: -8,
    versions: [
      {
        lines: [
          ['Sofa', 1],
          ['Cushion', 4],
        ],
        made: -7,
        sent: -6,
        rejected: -5,
      },
      {
        lines: [
          ['Sofa', 1],
          ['Cushion', 2],
        ],
        made: -4,
        sent: -2,
      },
    ],
  },
  {
    customer: 'Tania Rahman',
    phone: '01644000000',
    note: 'Two armchairs with cushions',
    expectedAmount: 60_000,
    salesperson: 'Mitu',
    saved: -6,
    versions: [
      {
        lines: [
          ['Armchair', 2],
          ['Cushion', 2],
        ],
        made: -5,
        sent: -4,
        accepted: -1,
      },
    ],
  },
  {
    customer: 'Green Valley Office',
    phone: '01822000000',
    note: 'A meeting table with chairs, and a sofa for guests',
    expectedAmount: 2_00_000,
    salesperson: 'Rafiq',
    saved: -3,
    versions: [
      {
        lines: [
          ['Dining set', 1],
          ['Sofa', 1],
        ],
        made: -2,
        asked: -1,
      },
    ],
  },
  {
    customer: 'রহিমা বেগম',
    phone: '01744000000',
    note: 'শোবার ঘরের জন্য একটি আলমারি',
    expectedAmount: 40_000,
    salesperson: 'Mitu',
    saved: -1,
    versions: [],
  },
];

/** The hour of a day at which each step was done, so that steps of one day keep their order. */
const HOUR = { saved: 9, made: 10, asked: 11, approved: 12, sent: 14, closed: 16 };

interface Setting {
  tx: Db;
  at: (day: number, hour: number) => Date;
  people: Map<string, string>;
  products: Map<string, string>;
}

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
    const at = (day: number, hour: number) =>
      new Date(startOfDay(now).getTime() + day * DAY + (hour * DAY) / 24);
    const saved = await tx
      .insert(users)
      .values(PEOPLE.map((person) => ({ ...person, passwordHash, createdAt: at(-60, 9) })))
      .returning({ id: users.id, name: users.name });
    const people = new Map(saved.map(({ id, name }) => [name, id]));
    const setting = { tx, at, people, products: await addProducts(tx, at, people.get('Farida')!) };
    for (const deal of DEALS) await addDeal(setting, deal);
    return true;
  });
}

async function addProducts(tx: Db, at: Setting['at'], actorId: string) {
  const createdAt = at(-60, 10);
  const saved = await tx
    .insert(products)
    .values(Object.entries(PRICES).map(([name, price]) => ({ name, price, createdAt })))
    .returning();
  await tx.insert(productChanges).values(
    saved.map(({ id: productId, name, price, listed }) => {
      return { productId, name, price, listed, actorId, happenedAt: createdAt };
    }),
  );
  return new Map(saved.map(({ id, name }) => [name, id]));
}

async function addDeal(setting: Setting, deal: SeedDeal): Promise<void> {
  const { tx, at } = setting;
  const { customer, phone, note, expectedAmount, lost } = deal;
  const actorId = setting.people.get(deal.salesperson)!;
  const createdAt = at(deal.saved, HOUR.saved);
  const [saved] = await tx
    .insert(deals)
    .values({
      ...{ customer, phone, note, expectedAmount, salespersonId: actorId, createdAt },
      stage: lost ? 'LOST' : deal.versions.some(({ sent }) => sent) ? 'QUOTED' : 'NEW',
      ...(lost && { lostReason: lost.reason, closedAt: at(lost.day, HOUR.closed) }),
    })
    .returning({ id: deals.id });
  const entry = { dealId: saved!.id, actorId };
  const story: NewHistoryEntry[] = [
    { ...entry, kind: 'DEAL_SAVED', amount: expectedAmount, happenedAt: createdAt },
  ];
  for (const [index, version] of deal.versions.entries()) {
    story.push(...(await addVersion(setting, entry, index + 1, version)));
  }
  if (lost) {
    const happenedAt = at(lost.day, HOUR.closed);
    story.push({ ...entry, kind: 'DEAL_LOST', words: lost.reason, happenedAt });
  }
  await tx.insert(historyEntries).values(story);
}

function statusOf({ asked, approved, sent, accepted, rejected }: SeedQuotation): QuotationStatus {
  if (accepted) return 'ACCEPTED';
  if (rejected) return 'REJECTED';
  if (sent) return 'SENT';
  return asked && !approved ? 'WAITING' : 'DRAFT';
}

async function addVersion(
  { tx, at, people, products: ids }: Setting,
  entry: { dealId: string; actorId: string },
  number: number,
  version: SeedQuotation,
): Promise<NewHistoryEntry[]> {
  const { made, asked, approved, sent, accepted, rejected } = version;
  const lines: Line[] = version.lines.map(([name, quantity]) => {
    return { productId: ids.get(name)!, name, price: PRICES[name], quantity };
  });
  const status = statusOf(version);
  const total = totalOf(lines);
  const director = people.get('Farida')!;
  const on = (day: number | undefined, step: keyof typeof HOUR) =>
    day === undefined ? null : at(day, HOUR[step]);
  const sentAt = on(sent, 'sent');
  const closedAt = on(accepted ?? rejected, 'closed');
  const [saved] = await tx
    .insert(quotations)
    .values({
      ...{ dealId: entry.dealId, number, status, total, sentAt, closedAt },
      askedAt: status === 'WAITING' ? on(asked, 'asked') : null,
      approvedBy: approved ? director : null,
      approvedAt: on(approved, 'approved'),
      validUntil: sentAt && lastMoment(sentAt),
      createdAt: at(made, HOUR.made),
    })
    .returning({ id: quotations.id });
  const quotationId = saved!.id;
  await tx
    .insert(quotationLines)
    .values(lines.map((line, index) => ({ ...line, quotationId, position: index + 1 })));
  if (accepted) {
    await tx
      .update(deals)
      .set({ stage: 'WON', acceptedQuotationId: quotationId, closedAt })
      .where(eq(deals.id, entry.dealId));
  }
  const about = { ...entry, quotationId, amount: total };
  const steps: [NewHistoryEntry['kind'], Date | null][] = [
    ['QUOTATION_MADE', on(made, 'made')],
    ['APPROVAL_ASKED', on(asked, 'asked')],
    ['APPROVED', on(approved, 'approved')],
    ['SENT', sentAt],
    [accepted ? 'ACCEPTED' : 'REJECTED', closedAt],
  ];
  const story = steps.flatMap(([kind, happenedAt]): NewHistoryEntry[] => {
    if (!happenedAt) return [];
    return [
      { ...about, kind, happenedAt, actorId: kind === 'APPROVED' ? director : entry.actorId },
    ];
  });
  if (accepted) story.push({ ...entry, kind: 'DEAL_WON', amount: total, happenedAt: closedAt! });
  return story;
}
