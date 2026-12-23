import { http, HttpResponse, type JsonBodyType } from 'msw';
import { setupServer } from 'msw/node';
import type { Balance, Employee, LeaveRequest, Session, Team } from '../../src/api/types';

/** Stands in for the API. It answers what a test tells it to and holds no rules of its own. */
export const server = setupServer();

export const SHIRIN = { id: 4, name: 'শিরিন আক্তার', role: 'employee' } as const;
export const KAMAL = { id: 2, name: 'Kamal Hossain', role: 'line_manager' } as const;
export const NASRIN = { id: 1, name: 'Nasrin Sultana', role: 'hr_officer' } as const;
export const sessionOf = (user: Session['user']): Session => ({ token: `token-${user.id}`, user });

const TYPES = ['Casual', 'Sick', 'Annual'].map((name, i) => ({ id: i + 1, name }));
export const leaveTypes = (year: number, days = [10, 14, 18]) =>
  TYPES.map((type, i) => ({ ...type, year, yearly_days: days[i]! }));

export const request = (changes: Partial<LeaveRequest> = {}): LeaveRequest => ({
  id: 7,
  employee: { id: SHIRIN.id, name: SHIRIN.name },
  leave_type: { id: 1, name: 'Casual' },
  start_date: '2027-01-07',
  end_date: '2027-01-11',
  working_days: 3,
  parts: [{ year: 2027, working_days: 3 }],
  reason: 'বোনের বিয়ে',
  status: 'pending',
  created_at: '2026-12-22T04:00:00.000Z',
  cancelled_at: null,
  decision: null,
  ...changes,
});

export const decided = (
  status: 'approved' | 'rejected',
  comment: string | null = null,
  changes: Partial<LeaveRequest> = {},
) =>
  request({
    status,
    decision: {
      outcome: status,
      decider: { id: KAMAL.id, name: KAMAL.name },
      comment,
      decided_at: '2026-12-22T20:30:00.000Z',
    },
    ...changes,
  });

export const balances = (year: number): Balance[] =>
  TYPES.map((leave_type) => ({
    leave_type,
    year,
    yearly_days: 10,
    approved: 3,
    pending: 2,
    balance: 7,
    available: 5,
  }));

export const LINE_3: Team = {
  id: 1,
  name: 'Sewing Line 3',
  manager: { id: KAMAL.id, name: KAMAL.name },
};
export const PEOPLE: Employee[] = [
  { ...NASRIN, email: 'nasrin@acme.test', team: null },
  { ...KAMAL, email: 'kamal@acme.test', team: { id: 1, name: 'Sewing Line 3' } },
  { ...SHIRIN, email: 'shirin@acme.test', team: { id: 1, name: 'Sewing Line 3' } },
];

export const page = <T>(items: T[], total = items.length) => ({
  items,
  page: 1,
  page_size: 20,
  total,
});

export interface Call {
  /** For example "POST /leave-requests" */
  route: string;
  query: Record<string, string>;
  body: unknown;
  token: string | null;
}

type Method = 'get' | 'post' | 'put' | 'patch';
type Reply =
  JsonBodyType | Response | ((call: Call) => JsonBodyType | Response | Promise<Response>);

export const fail = (status: number, message: string, fields: Record<string, string> = {}) =>
  HttpResponse.json(
    {
      statusCode: status,
      message,
      errors: Object.entries(fields).map(([field, text]) => ({ field, message: text })),
    },
    { status },
  );

/** Answers one route, for example `on('get /me', ...)`, and returns the calls it got. */
export function on(route: string, reply: Reply): Call[] {
  const [method, path] = route.split(' ') as [Method, string];
  const calls: Call[] = [];
  server.use(
    http[method](`*/api${path}`, async ({ request: sent }) => {
      const text = await sent.text();
      const url = new URL(sent.url);
      const call: Call = {
        route: `${sent.method} ${url.pathname.replace('/api', '')}`,
        query: Object.fromEntries(url.searchParams),
        body: text ? (JSON.parse(text) as unknown) : undefined,
        token: sent.headers.get('authorization'),
      };
      calls.push(call);
      const answer: unknown = typeof reply === 'function' ? await reply(call) : reply;
      return answer instanceof Response ? answer : HttpResponse.json(answer as JsonBodyType);
    }),
  );
  return calls;
}

/** An answer that arrives only when the test says so. */
export function later() {
  let arrive: (body: JsonBodyType) => void = () => undefined;
  const reply = new Promise<Response>((resolve) => {
    arrive = (body) => resolve(HttpResponse.json(body));
  });
  return { reply, arrive };
}
