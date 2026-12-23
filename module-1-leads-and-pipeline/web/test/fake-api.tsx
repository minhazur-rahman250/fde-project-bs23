import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { createQueryClient } from '../src/api/queries.js';
import type { HistoryEntry, Lead, SignedIn, StepTotal } from '../src/api/types.js';
import { App } from '../src/app.js';
import { startSession } from '../src/lib/session.js';

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

export const KARIM = { id: id(1), name: 'Karim' };
export const SUMI = { id: id(2), name: 'Sumi' };
export const karim: SignedIn = { token: 'token-k', user: { ...KARIM, role: 'SALESPERSON' } };
export const sumi: SignedIn = { token: 'token-s', user: { ...SUMI, role: 'SALESPERSON' } };
export const farhana: SignedIn = {
  token: 'token-f',
  user: { id: id(3), name: 'Farhana', role: 'OWNER' },
};

export const RINA: Lead = {
  id: id(11),
  name: 'Rina',
  phone: '01711000000',
  source: 'FACEBOOK',
  note: 'Wedding stage',
  amount: 50000,
  step: 'NEW',
  lostReason: null,
  lostReasonText: null,
  salesperson: KARIM,
  version: 3,
  cameInAt: '2026-12-02T04:00:00.000Z',
  lastTouchedAt: '2026-12-02T04:00:00.000Z',
  waiting: true,
  allowedSteps: ['PROPOSAL_SENT', 'LOST'],
};
export const LOST_RINA: Lead = {
  ...RINA,
  step: 'LOST',
  lostReason: 'TOO_EXPENSIVE',
  waiting: false,
  allowedSteps: [],
};

export const TOTALS: StepTotal[] = [
  { step: 'NEW', count: 1, total: 50000 },
  { step: 'PROPOSAL_SENT', count: 3, total: 140000 },
  { step: 'WON', count: 0, total: 0 },
  { step: 'LOST', count: 0, total: 0 },
];

export const MOVED: HistoryEntry = {
  id: id(21),
  kind: 'STEP',
  happenedAt: '2026-12-03T05:20:00.000Z',
  actor: KARIM,
  fromStep: 'NEW',
  toStep: 'PROPOSAL_SENT',
  lostReason: null,
  lostReasonText: null,
  fromSalesperson: null,
  toSalesperson: null,
};

export interface Sent {
  route: string;
  query: string;
  token: string | null;
  body: unknown;
}

/** What a route answers: data for 200, or a status with an error. */
type Reply = { status: number; body: unknown } | (() => unknown);
export const answer = (body: unknown): Reply => ({ status: 200, body });
export const refuse = (
  status: number,
  code: string,
  message: string,
  more: object = {},
): Reply => ({
  status,
  body: { statusCode: status, code, message, ...more },
});
export const NO_CONNECTION: Reply = () => {
  throw new TypeError('Failed to fetch');
};

export const pageOf = (items: Lead[], total = items.length, page = 1) =>
  answer({ items, page, pageSize: 20, total });

/** Answers like the API. Replies can be changed while a test runs. */
export function fakeApi(replies: Record<string, Reply>) {
  const all: Record<string, Reply> = {
    'GET /leads': pageOf([RINA]),
    'GET /pipeline': answer(TOTALS),
    'GET /salespeople': answer([KARIM, SUMI]),
    [`GET /leads/${RINA.id}`]: answer(RINA),
    [`GET /leads/${RINA.id}/history`]: answer([]),
    ...replies,
  };
  const sent: Sent[] = [];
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
    const { status, body } = typeof reply === 'function' ? { status: 200, body: reply() } : reply;
    return Response.json(body, { status });
  });
  return {
    replies: all,
    sent,
    to: (route: string) => sent.filter((request) => request.route === route),
  };
}

/** Opens the whole app at an address, signed in or not. */
export function open(address: string, signedIn: SignedIn | null = karim) {
  if (signedIn) startSession(signedIn);
  window.history.replaceState(null, '', address);
  render(<App queries={createQueryClient()} />);
  return userEvent.setup();
}
