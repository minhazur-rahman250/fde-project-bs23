import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import type {
  Deal,
  ErrorAnswer,
  FieldCode,
  HistoryEntry,
  ListedDeal,
  Product,
  Quotation,
  SignedIn,
} from '../src/api/types.js';
import { App } from '../src/app.js';
import { startSession } from '../src/lib/session.js';

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

export const RAFIQ = { id: id(1), name: 'Rafiq' };
export const rafiq: SignedIn = {
  token: 'token-r',
  user: { ...RAFIQ, role: 'SALESPERSON', twoStepOn: false },
};
export const mitu: SignedIn = {
  token: 'token-m',
  user: { id: id(2), name: 'Mitu', role: 'SALESPERSON', twoStepOn: false },
};
export const farida: SignedIn = {
  token: 'token-f',
  user: { id: id(3), name: 'Farida', role: 'DIRECTOR', twoStepOn: false },
};

export const SOFA: Product = { id: id(31), name: 'Sofa', price: 60_000, listed: true, version: 1 };
export const CUSHION: Product = {
  id: id(32),
  name: 'Cushion',
  price: 1_500,
  listed: true,
  version: 1,
};

/** Made on Tuesday 1 Dec 2026 at 10:00 in Dhaka. */
export const DRAFT: Quotation = {
  id: id(21),
  number: 1,
  status: 'DRAFT',
  total: 63_000,
  version: 4,
  lines: [
    { productId: SOFA.id, name: 'Sofa', price: 60_000, quantity: 1 },
    { productId: CUSHION.id, name: 'Cushion', price: 1_500, quantity: 2 },
  ],
  needsApproval: false,
  askedAt: null,
  approvedBy: null,
  approvedAt: null,
  directorComment: null,
  sentAt: null,
  validUntil: null,
  closedAt: null,
  createdAt: '2026-12-01T04:00:00.000Z',
};
export const SENT: Quotation = {
  ...DRAFT,
  status: 'SENT',
  sentAt: '2026-12-01T04:00:00.000Z',
  validUntil: '2026-12-16T17:59:59.999Z',
};

export const HASAN: Deal = {
  id: id(11),
  customer: 'Mr Hasan',
  phone: '01711000000',
  note: 'A sofa set',
  expectedAmount: 80_000,
  salesperson: RAFIQ,
  stage: 'NEW',
  lostReason: null,
  wonAmount: null,
  closedAt: null,
  version: 3,
  createdAt: '2026-12-01T03:00:00.000Z',
  quotations: [],
};
export const listed: ListedDeal = {
  ...HASAN,
  latest: { number: 1, status: 'DRAFT', total: 63_000 },
};

export const SAVED: HistoryEntry = {
  kind: 'DEAL_SAVED',
  happenedAt: '2026-12-01T03:05:00.000Z',
  actor: RAFIQ,
  quotation: null,
  amount: 80_000,
  words: null,
  changes: null,
};

interface Plain {
  status: number;
  body?: unknown;
}
/** What a route answers: data for 200, or a status with an error. A function runs when it is asked. */
type Reply = Plain | (() => Plain);
export const answer = (body: unknown): Plain => ({ status: 200, body });
export const DONE: Plain = { status: 204 };
export const refuse = (
  status: number,
  code: ErrorAnswer['code'],
  more: Partial<ErrorAnswer> = {},
): Plain => ({ status, body: { statusCode: status, code, message: code, ...more } });
export const wrong = (field: string, code: FieldCode) =>
  refuse(422, 'INVALID_FIELDS', { fields: [{ field, code, message: code }] });
export const NO_CONNECTION: Reply = () => {
  throw new TypeError('Failed to fetch');
};

export const pageOf = (items: unknown[], total = items.length, page = 1) =>
  answer({ items, page, pageSize: 20, total });
export const dealsOf = (items: ListedDeal[], total = items.length, page = 1) =>
  answer({ items, page, pageSize: 20, total, counts: { NEW: total, QUOTED: 0, WON: 0, LOST: 0 } });
export const withQuotations = (...quotations: Quotation[]) => answer({ ...HASAN, quotations });

/** The address of the deal, in the app and in the API. */
export const AT = `/deals/${HASAN.id}`;

/** Answers like the API. Replies can be changed while a test runs. */
export function fakeApi(replies: Record<string, Reply> = {}) {
  const all: Record<string, Reply> = {
    'GET /me': answer(rafiq.user),
    'GET /deals': dealsOf([listed]),
    'GET /products': pageOf([CUSHION, SOFA]),
    'GET /numbers': answer({ month: '2026-12', won: 0, total: 0, sent: 0, accepted: 0 }),
    'GET /quotations/waiting': pageOf([]),
    [`GET ${AT}`]: answer(HASAN),
    [`GET ${AT}/history`]: pageOf([SAVED]),
    ...replies,
  };
  const sent: { route: string; query: string; token: string | null; body: unknown }[] = [];
  vi.stubGlobal('fetch', async (request: Request) => {
    const { pathname, search } = new URL(request.url);
    const route = `${request.method} ${pathname.replace('/api', '')}`;
    const text = await request.text();
    const token = request.headers.get('authorization');
    sent.push({ route, query: search, token, body: text ? JSON.parse(text) : undefined });
    // As with a real server, the answer takes a moment.
    await new Promise((resolve) => setTimeout(resolve, 10));
    const found = all[route];
    if (!found) throw new Error(`no reply for ${route}`);
    const reply = typeof found === 'function' ? found() : found;
    if (reply.status === 204) return new Response(null, { status: 204 });
    return Response.json(reply.body, { status: reply.status });
  });
  return { replies: all, to: (route: string) => sent.filter((one) => one.route === route) };
}

/** Opens the whole app at an address, signed in or not. */
export function open(address: string, signedIn: SignedIn | null = rafiq) {
  if (signedIn) startSession(signedIn);
  window.history.replaceState(null, '', address);
  render(<App />);
  return userEvent.setup();
}
