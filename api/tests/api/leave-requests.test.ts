import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import { TestApi, badFields, NOT_FOUND, type Who } from './harness.js';

let api: TestApi;
beforeAll(async () => void (api = await TestApi.start()));
beforeEach(() => api.reset());
afterAll(() => api.stop());

const form = (changes: object = {}) => ({
  leave_type_id: 1,
  start_date: '2027-01-07',
  end_date: '2027-01-11',
  reason: "Sister's wedding",
  ...changes,
});
const send = (changes: object = {}, who: Who = 'shirin') =>
  api.as(who).post('/leave-requests', form(changes));
const refusesNothingSaved = async (changes: object, errors: object[]) => {
  const answer = await send(changes);
  expect(answer.status).toBe(422);
  expect(answer.body.errors).toEqual(errors);
  expect(await api.requestCount()).toBe(0);
};

describe('US-03 who sees a request', () => {
  const statusFor = async (who: Who) => {
    const { id } = await api.pending('shirin', '2027-01-07', '2027-01-11');
    return (await api.as(who).get(`/leave-requests/${id}`)).status;
  };
  test('AC-03.1 hides a request from another employee', async () => {
    expect(await statusFor('jamal')).toBe(404);
  });
  test("AC-03.2 hides a request from another team's manager", async () => {
    expect(await statusFor('farida')).toBe(404);
  });
  test('AC-03.3 shows a team request to its line manager', async () => {
    expect(await statusFor('kamal')).toBe(200);
  });
  test('AC-03.4 shows any request to the HR officer', async () => {
    expect(await statusFor('nasrin')).toBe(200);
  });
  test('AC-03.5 answers 404 the same way for missing and hidden requests', async () => {
    const { id } = await api.pending('jamal', '2027-01-07', '2027-01-11');
    const hidden = await api.as('shirin').get(`/leave-requests/${id}`);
    const missing = await api.as('shirin').get('/leave-requests/9999');
    expect([hidden.status, hidden.body]).toEqual([404, NOT_FOUND]);
    expect(missing.text).toBe(hidden.text);
  });
  test('lists only what the caller may see', async () => {
    for (const who of ['shirin', 'rubel', 'kamal', 'jamal'] as const) {
      await api.pending(who, '2027-01-10', '2027-01-10');
    }
    const total = async (who: Who, query = '') =>
      (await api.as(who).get(`/leave-requests${query}`)).body.total;
    expect(await total('shirin')).toBe(1);
    expect(await total('kamal')).toBe(3);
    expect(await total('kamal', '?mine=true')).toBe(1);
    expect(await total('farida')).toBe(1);
    expect(await total('nasrin')).toBe(4);
    expect(await total('nasrin', `?q=${encodeURIComponent('রুবেল')}`)).toBe(1);
  });
});

describe('US-07 apply', () => {
  test('AC-07.1 creates a pending request with its working days', async () => {
    const answer = await send();
    expect(answer.status).toBe(201);
    expect(answer.body).toEqual({
      id: 1,
      employee: { id: api.id('shirin'), name: 'শিরিন আক্তার' },
      leave_type: { id: 1, name: 'Casual' },
      start_date: '2027-01-07',
      end_date: '2027-01-11',
      working_days: 3,
      parts: [{ year: 2027, working_days: 3 }],
      reason: "Sister's wedding",
      status: 'pending',
      created_at: api.clock.now().toISOString(),
      cancelled_at: null,
      decision: null,
    });
  });
  test('AC-07.2 saves a Bangla reason unchanged', async () => {
    const { id } = (await send({ reason: 'বোনের বিয়ে' })).body;
    const saved = await api.as('shirin').get(`/leave-requests/${id}`);
    expect(saved.body.reason).toBe('বোনের বিয়ে');
  });
  test('refuses the HR officer, whose leave is not handled here', async () => {
    expect((await send({}, 'nasrin')).status).toBe(403);
    expect((await api.as('nasrin').post('/leave-requests/preview', form())).status).toBe(403);
  });
});

describe('US-08 preview', () => {
  const preview = async (start_date: string, end_date: string) =>
    api.as('shirin').post('/leave-requests/preview', { leave_type_id: 1, start_date, end_date });

  test('AC-08.4 previews a shortfall without saving a request', async () => {
    await api.approved('shirin', '2027-02-07', '2027-02-15');
    const answer = await preview('2027-01-24', '2027-01-27');
    expect(answer.status).toBe(200);
    expect(answer.body).toEqual({
      working_days: 4,
      parts: [{ year: 2027, working_days: 4, available_before: 3, available_after: -1 }],
    });
    expect(await api.requestCount()).toBe(1);
  });
  test('shows each year of a year-end range', async () => {
    const answer = await preview('2026-12-28', '2027-01-03');
    expect(answer.body.parts).toEqual([
      { year: 2026, working_days: 4, available_before: 10, available_after: 6 },
      { year: 2027, working_days: 1, available_before: 10, available_after: 9 },
    ]);
    expect((await preview('2027-01-15', '2027-01-16')).status).toBe(422);
  });
});

describe('US-09 clear errors', () => {
  const noWorkingDay = 'These dates contain no working day.';
  test('AC-09.1 rejects a request with no end date naming end_date', () =>
    refusesNothingSaved({ end_date: undefined }, [
      { field: 'end_date', message: 'Enter an end date.' },
    ]));
  test('AC-09.2 rejects an end date before the start date', () =>
    refusesNothingSaved({ start_date: '2027-01-11', end_date: '2027-01-07' }, [
      { field: 'end_date', message: 'The end date must be on or after the start date.' },
    ]));
  test('AC-09.3 rejects a request with no working day', () =>
    refusesNothingSaved({ start_date: '2027-01-15', end_date: '2027-01-16' }, [
      { field: 'start_date', message: noWorkingDay },
      { field: 'end_date', message: noWorkingDay },
    ]));
  test('AC-09.4 rejects a start date in the past in Dhaka time', () =>
    refusesNothingSaved({ start_date: '2026-12-21' }, [
      { field: 'start_date', message: 'The start date cannot be in the past.' },
    ]));
  test('AC-09.5 rejects an empty or too long reason', async () => {
    await refusesNothingSaved({ reason: '   ' }, [{ field: 'reason', message: 'Enter a reason.' }]);
    await refusesNothingSaved({ reason: 'x'.repeat(501) }, [
      { field: 'reason', message: 'The reason can be at most 500 characters.' },
    ]);
    expect((await send({ reason: 'ক'.repeat(500) })).status).toBe(201);
  });
  test('AC-09.6 rejects an unknown leave type', () =>
    refusesNothingSaved({ leave_type_id: 99 }, [
      { field: 'leave_type_id', message: 'Choose a leave type.' },
    ]));
  test('names every bad field at once, with rules on dates and saved types too', async () => {
    const answer = await send({ leave_type_id: 99, start_date: '2026-12-01', reason: '' });
    expect(badFields(answer.body)).toEqual(['reason', 'leave_type_id', 'start_date']);
    const format = await send({ start_date: '07/01/2027', end_date: '2027-02-30' });
    expect(format.body.errors.map((e) => e.message)).toEqual([
      'Enter a date as YYYY-MM-DD.',
      'Enter a date as YYYY-MM-DD.',
    ]);
  });
});

describe('US-10 balance', () => {
  test('AC-10.1 rejects leave longer than the balance', async () => {
    await api.approved('shirin', '2027-02-07', '2027-02-15');
    const answer = await api.apply('shirin', '2027-01-24', '2027-01-27');
    expect(answer.status).toBe(409);
    expect(answer.body.message).toBe('Not enough Casual leave: 3 days available, 4 requested');
    expect(await api.requestCount()).toBe(1);
  });
  test('AC-10.2 accepts leave equal to the balance', async () => {
    await api.approved('shirin', '2027-02-07', '2027-02-15');
    expect((await api.apply('shirin', '2027-01-24', '2027-01-26')).status).toBe(201);
  });
  test('AC-10.3 counts pending days against the balance', async () => {
    await api.approved('shirin', '2027-02-07', '2027-02-11');
    await api.pending('shirin', '2027-02-14', '2027-02-16');
    expect((await api.apply('shirin', '2027-01-24', '2027-01-26')).status).toBe(409);
  });
});

describe('US-11 overlap', () => {
  test('AC-11.1 rejects a request starting on the last day of an approved one', async () => {
    await api.approved('shirin', '2027-01-17', '2027-01-21');
    const answer = await api.apply('shirin', '2027-01-21', '2027-01-24', 'Sick');
    expect(answer.status).toBe(409);
    expect(answer.body.message).toBe('This overlaps your request of 17 Jan 2027 to 21 Jan 2027');
    expect(await api.requestCount()).toBe(1);
  });
  test('AC-11.2 accepts a request that starts after another ends', async () => {
    await api.approved('shirin', '2027-01-17', '2027-01-21');
    expect((await api.apply('shirin', '2027-01-24', '2027-01-25')).status).toBe(201);
  });
  test('AC-11.3 rejects a request inside a pending one', async () => {
    await api.pending('shirin', '2027-01-17', '2027-01-21');
    expect((await api.apply('shirin', '2027-01-19', '2027-01-20')).status).toBe(409);
  });
  test('AC-11.4 ignores rejected and cancelled requests when checking overlap', async () => {
    await api.rejected('shirin', '2027-01-17', '2027-01-21');
    await api.cancelled('shirin', '2027-01-17', '2027-01-21');
    expect((await api.apply('shirin', '2027-01-17', '2027-01-21')).status).toBe(201);
  });
  test('AC-11.5 allows different people to take the same days', async () => {
    await api.approved('jamal', '2027-01-17', '2027-01-21');
    expect((await api.apply('shirin', '2027-01-17', '2027-01-21')).status).toBe(201);
  });
  test('reports the overlap before the balance', async () => {
    await api.approved('shirin', '2027-01-10', '2027-01-21');
    const answer = await api.apply('shirin', '2027-01-21', '2027-01-25');
    expect(answer.body.message).toMatch(/^This overlaps/);
  });
});

describe('US-12 year end', () => {
  test('AC-12.1 splits a year-end request by calendar year', async () => {
    const answer = await api.apply('shirin', '2026-12-28', '2027-01-03');
    expect([answer.status, answer.body.working_days]).toEqual([201, 5]);
    expect(answer.body.parts).toEqual([
      { year: 2026, working_days: 4 },
      { year: 2027, working_days: 1 },
    ]);
  });
  test('AC-12.3 rejects a year-end request when one year lacks days', async () => {
    const path = '/leave-types/1/entitlements/2026';
    await api.as('nasrin').put(path, { yearly_days: 3 });
    const answer = await api.apply('shirin', '2026-12-28', '2027-01-03');
    expect(answer.status).toBe(409);
    expect(answer.body.message).toBe(
      'Not enough Casual leave in 2026: 3 days available, 4 requested',
    );
    expect(await api.requestCount()).toBe(0);
  });
  test('copies yearly days into a year that has none when a request is saved', async () => {
    await api.as('nasrin').post('/leave-types', { name: 'Study', yearly_days: 5 });
    api.types.Study = (await api.balance('shirin', 2026, 'Study')).leave_type.id;
    await api.pending('shirin', '2027-01-10', '2027-01-12', 'Study');
    const path = `/leave-types/${api.types.Study}/entitlements/2026`;
    expect((await api.as('nasrin').put(path, { yearly_days: 1 })).status).toBe(200);
    expect(await api.balance('shirin', 2027, 'Study')).toMatchObject({
      yearly_days: 5,
      available: 2,
    });
  });
});

describe('US-13 cancel', () => {
  const cancel = (who: Who, id: number) => api.as(who).post(`/leave-requests/${id}/cancel`);

  test('AC-13.1 cancels a pending request and releases its days', async () => {
    const { id } = await api.pending('shirin', '2027-01-07', '2027-01-11');
    expect((await api.balance('shirin')).available).toBe(7);
    const answer = await cancel('shirin', id);
    expect([answer.status, answer.body.status]).toEqual([200, 'cancelled']);
    expect(answer.body.cancelled_at).toBe(api.clock.now().toISOString());
    expect((await api.balance('shirin')).available).toBe(10);
  });
  test('AC-13.2 refuses to cancel an approved request', async () => {
    const { id } = await api.approved('shirin', '2027-01-07', '2027-01-11');
    const answer = await cancel('shirin', id);
    expect(answer.status).toBe(409);
    expect(answer.body.message).toBe('Only pending requests can be cancelled.');
    expect(await api.status(id)).toBe('approved');
  });
  test('AC-13.3 refuses to cancel a rejected or cancelled request', async () => {
    const rejected = await api.rejected('shirin', '2027-01-07', '2027-01-11');
    const cancelled = await api.cancelled('shirin', '2027-01-07', '2027-01-11');
    expect((await cancel('shirin', rejected.id)).status).toBe(409);
    expect((await cancel('shirin', cancelled.id)).status).toBe(409);
    expect(await api.status(rejected.id)).toBe('rejected');
  });
  test("AC-13.4 hides another employee's request from cancel", async () => {
    const { id } = await api.pending('jamal', '2027-01-07', '2027-01-11');
    for (const who of ['shirin', 'farida', 'nasrin'] as const) {
      expect((await cancel(who, id)).status).toBe(404);
    }
    expect(await api.status(id)).toBe('pending');
  });
});

describe('US-14 and US-28 lists', () => {
  const list = async (who: Who, query: string) =>
    (await api.as(who).get(`/leave-requests?${query}`)).body;

  test('AC-14.1 pages the list of my requests', async () => {
    for (let i = 0; i < 25; i++) await api.cancelled('shirin', '2027-01-10', '2027-01-10');
    const second = await list('shirin', 'page=2&page_size=20');
    expect(second).toMatchObject({ page: 2, page_size: 20, total: 25 });
    expect(second.items.map((item) => item.id)).toEqual([5, 4, 3, 2, 1]);
    expect((await list('shirin', '')).items).toHaveLength(20);
  });
  test('AC-14.2 filters my requests by status', async () => {
    await api.pending('shirin', '2027-01-10', '2027-01-10');
    await api.approved('shirin', '2027-01-11', '2027-01-11');
    await api.rejected('shirin', '2027-01-12', '2027-01-12');
    const { items } = await list('shirin', 'status=pending');
    expect(items.map((item) => item.status)).toEqual(['pending']);
  });
  test('AC-14.3 sorts my requests by start date', async () => {
    for (const day of ['2027-01-24', '2027-01-07', '2027-02-03']) {
      await api.pending('shirin', day, day);
    }
    const order = async (sort: string) =>
      (await list('shirin', `sort=${sort}`)).items.map((item) => item.start_date);
    expect(await order('start_date')).toEqual(['2027-01-07', '2027-01-24', '2027-02-03']);
    expect(await order('-start_date')).toEqual(['2027-02-03', '2027-01-24', '2027-01-07']);
    expect(await order('created_at')).toEqual(['2027-01-24', '2027-01-07', '2027-02-03']);
  });
  test('AC-28.1 filters all requests by status and leave type for HR', async () => {
    await api.pending('shirin', '2027-01-10', '2027-01-10');
    await api.pending('jamal', '2027-01-10', '2027-01-10');
    await api.pending('kamal', '2027-01-10', '2027-01-10', 'Sick');
    await api.approved('rubel', '2027-01-10', '2027-01-10');
    await api.rejected('rubel', '2027-01-12', '2027-01-12');
    const page = await list('nasrin', 'status=pending&leave_type_id=1&page=1&page_size=20');
    expect(page.total).toBe(2);
    expect(page.items.map((item) => item.employee.id)).toEqual([api.id('jamal'), api.id('shirin')]);
  });
  test('AC-28.2 filters all requests by date range for HR', async () => {
    await api.pending('shirin', '2026-12-27', '2026-12-31');
    const across = await api.pending('jamal', '2026-12-28', '2027-01-03');
    const inside = await api.pending('rubel', '2027-01-31', '2027-02-01');
    await api.pending('kamal', '2027-02-01', '2027-02-01');
    const { items } = await list('nasrin', 'from=2027-01-01&to=2027-01-31&sort=created_at');
    expect(items.map((item) => item.id)).toEqual([across.id, inside.id]);
  });
  test.each([
    ['from=2027-02-01&to=2027-01-01', 'from'],
    ['status=open', 'status'],
    ['sort=name', 'sort'],
    ['leave_type_id=x', 'leave_type_id'],
    ['mine=1', 'mine'],
    ['to=tomorrow', 'to'],
    ['order=asc', 'order'],
  ])('refuses %s', async (query, field) => {
    const answer = await api.as('nasrin').get(`/leave-requests?${query}`);
    expect([answer.status, badFields(answer.body)]).toEqual([422, [field]]);
  });
});
