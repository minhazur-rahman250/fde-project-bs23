import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import type { Call, ErrorAnswer, HistoryEntry, Lead, SignedIn } from '../src/api/types.js';
import { App } from '../src/app.js';
import { startSession } from '../src/lib/session.js';

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

export const SUMI = { id: id(1), name: 'Sumi' };
export const JAMIL = { id: id(2), name: 'Jamil' };
export const sumi: SignedIn = {
  token: 'token-s',
  user: { ...SUMI, role: 'SALESPERSON', twoStepOn: false },
};
export const jamil: SignedIn = {
  token: 'token-j',
  user: { ...JAMIL, role: 'SALESPERSON', twoStepOn: false },
};
export const rahim: SignedIn = {
  token: 'token-r',
  user: { id: id(3), name: 'Rahim', role: 'MANAGER', twoStepOn: false },
};

export const SCHOOL: Lead = {
  id: id(11),
  name: 'the school',
  phone: '01711000000',
  note: '150 shirts',
  salesperson: SUMI,
  version: 3,
  createdAt: '2026-12-08T04:00:00.000Z',
  nextCallAt: '2026-12-13T05:00:00.000Z',
};

/** On Sunday 13 Dec 2026 at 11:00 in Dhaka. */
export const CALL: Call = {
  id: id(21),
  lead: { id: SCHOOL.id, name: SCHOOL.name, phone: SCHOOL.phone },
  salesperson: SUMI,
  kind: 'CALL',
  dueAt: '2026-12-13T05:00:00.000Z',
  note: 'About sizes',
  state: 'PLANNED',
  list: 'UPCOMING',
  outcome: null,
  finishedAt: null,
};

export const GIVEN: HistoryEntry = {
  id: 1,
  kind: 'HANDED_OVER',
  happenedAt: '2026-12-12T03:05:00.000Z',
  actor: { id: id(3), name: 'Rahim' },
  callKind: null,
  dueAt: null,
  oldDueAt: null,
  words: null,
  changes: null,
  from: SUMI,
  to: JAMIL,
};

export const NOTHING = { OVERDUE: 0, TODAY: 0, UPCOMING: 0, DONE_THIS_WEEK: 0 };
export const people = [
  { ...JAMIL, email: 'jamil@acme.test', active: true, plannedCalls: 0 },
  { ...SUMI, email: 'sumi@acme.test', active: true, plannedCalls: 2 },
];

/** What a route answers: data for 200, or a status with an error. */
type Reply = { status: number; body?: unknown } | (() => never);
export const answer = (body: unknown): Reply => ({ status: 200, body });
export const DONE: Reply = { status: 204 };
export const refuse = (
  status: number,
  code: ErrorAnswer['code'],
  more: Partial<ErrorAnswer> = {},
): Reply => ({ status, body: { statusCode: status, code, message: code, ...more } });
export const wrong = (field: string, code: 'REQUIRED' | 'IN_PAST' | 'WRONG_CODE' | 'NOT_A_PHONE') =>
  refuse(422, 'INVALID_FIELDS', { fields: [{ field, code, message: code }] });
export const NO_CONNECTION: Reply = () => {
  throw new TypeError('Failed to fetch');
};

export const pageOf = (items: unknown[], total = items.length, page = 1) =>
  answer({ items, page, pageSize: 20, total });
export const callsOf = (items: Call[], counts: object = {}) =>
  answer({ items, page: 1, pageSize: 20, total: items.length, counts: { ...NOTHING, ...counts } });

/** Answers like the API. Replies can be changed while a test runs. */
export function fakeApi(replies: Record<string, Reply> = {}) {
  const all: Record<string, Reply> = {
    'GET /me': answer(sumi.user),
    'GET /calls': callsOf([CALL], { UPCOMING: 1 }),
    'GET /leads': pageOf([SCHOOL]),
    'GET /numbers': answer([]),
    'GET /salespeople': answer(people),
    [`GET /leads/${SCHOOL.id}`]: answer(SCHOOL),
    [`GET /leads/${SCHOOL.id}/calls`]: pageOf([CALL]),
    [`GET /leads/${SCHOOL.id}/history`]: pageOf([GIVEN]),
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
    const reply = all[route];
    if (!reply) throw new Error(`no reply for ${route}`);
    if (typeof reply === 'function') return reply();
    if (reply.status === 204) return new Response(null, { status: 204 });
    return Response.json(reply.body, { status: reply.status });
  });
  return { replies: all, to: (route: string) => sent.filter((one) => one.route === route) };
}

/** Opens the whole app at an address, signed in or not. */
export function open(address: string, signedIn: SignedIn | null = sumi) {
  if (signedIn) startSession(signedIn);
  window.history.replaceState(null, '', address);
  render(<App />);
  return userEvent.setup();
}
