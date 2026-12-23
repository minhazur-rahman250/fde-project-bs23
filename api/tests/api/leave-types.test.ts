import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import { rows, TestApi, badFields, NOT_FOUND } from './harness.js';

let api: TestApi;
beforeAll(async () => void (api = await TestApi.start()));
beforeEach(() => api.reset());
afterAll(() => api.stop());

const typeNames = async () =>
  rows(await api.as('nasrin').get('/leave-types')).map((type) => type.name);
const setCasual = (yearly_days: unknown, year: number | string = 2027) =>
  api.as('nasrin').put(`/leave-types/${api.types.Casual}/entitlements/${year}`, { yearly_days });

describe('US-02 roles', () => {
  test.each([
    ['AC-02.2 refuses leave type changes by an employee', 'shirin'],
    ['AC-02.3 refuses leave type changes by a line manager', 'kamal'],
  ] as const)('%s', async (_, who) => {
    const answer = await api.as(who).post('/leave-types', { name: 'Extra', yearly_days: 5 });
    expect(answer.status).toBe(403);
    expect(answer.body.message).toBe('You are not allowed to do this.');
    expect(await typeNames()).toEqual(['Casual', 'Sick', 'Annual']);
  });
});

describe('US-04 balances', () => {
  test('AC-04.1 shows yearly approved pending balance and available days', async () => {
    await api.approved('shirin', '2027-01-10', '2027-01-12');
    await api.pending('shirin', '2027-01-17', '2027-01-18');
    expect(await api.balance('shirin')).toEqual({
      leave_type: { id: 1, name: 'Casual' },
      year: 2027,
      yearly_days: 10,
      approved: 3,
      pending: 2,
      balance: 7,
      available: 5,
    });
  });

  test('AC-04.2 shows full yearly days when nothing is used', async () => {
    const answer = await api.as('shirin').get('/me/balances?year=2027');
    expect(rows(answer).map((row) => row.available)).toEqual([10, 14, 18]);
  });

  test("AC-04.3 hides another employee's balances", async () => {
    const answer = await api.as('shirin').get(`/employees/${api.id('jamal')}/balances`);
    expect([answer.status, answer.body]).toEqual([404, NOT_FOUND]);
  });

  test("AC-28.3 shows any employee's balances to HR", async () => {
    for (const who of ['shirin', 'jamal', 'kamal'] as const) {
      const answer = await api.as('nasrin').get(`/employees/${api.id(who)}/balances`);
      expect(answer.status).toBe(200);
      expect(rows(answer)[0]).toMatchObject({ year: 2026, available: 10 });
    }
  });

  test("shows a manager only their own team's balances", async () => {
    const status = async (who: 'shirin' | 'jamal' | 'farida') =>
      (await api.as('kamal').get(`/employees/${api.id(who)}/balances`)).status;
    expect([await status('shirin'), await status('jamal'), await status('farida')]).toEqual([
      200, 404, 404,
    ]);
  });

  test('takes a later year from the latest earlier one, and has none before the first', async () => {
    expect((await api.balance('shirin', 2030)).yearly_days).toBe(10);
    expect((await api.balance('shirin', 2020)).yearly_days).toBe(0);
    expect((await api.as('shirin').get('/me/balances?year=20x7')).status).toBe(422);
  });
});

describe('US-24 leave types', () => {
  test('AC-24.1 adds a leave type with yearly days', async () => {
    const answer = await api
      .as('nasrin')
      .post('/leave-types', { name: 'Maternity', yearly_days: 112 });
    expect(answer.status).toBe(201);
    expect(answer.body).toMatchObject({ name: 'Maternity', year: 2026, yearly_days: 112 });
    expect((await api.balance('shirin', 2026, 'Maternity')).available).toBe(112);
    expect((await api.balance('shirin', 2027, 'Maternity')).available).toBe(112);
  });

  test('AC-24.2 refuses a duplicate leave type name', async () => {
    const answer = await api
      .as('nasrin')
      .post('/leave-types', { name: ' casual ', yearly_days: 1 });
    expect(answer.status).toBe(409);
    expect(answer.body.message).toBe('A leave type with this name already exists.');
  });

  test('AC-24.3 refuses yearly days outside 0 to 366 or not whole', async () => {
    for (const yearly_days of [-1, 2.5, 400, '5', null, undefined]) {
      const answer = await api.as('nasrin').post('/leave-types', { name: 'Odd', yearly_days });
      expect([answer.status, badFields(answer.body)]).toEqual([422, ['yearly_days']]);
    }
    expect(await typeNames()).not.toContain('Odd');
  });
});

describe('US-25 yearly days', () => {
  test('lists the yearly days of this year or the next, and no other', async () => {
    const list = (query: string) => api.as('nasrin').get(`/leave-types${query}`);
    const days = async (query: string) =>
      rows(await list(query)).map(({ name, year, yearly_days }) => [name, year, yearly_days]);
    await api.as('nasrin').post('/leave-types', { name: 'Study', yearly_days: 4 });
    await setCasual(12);
    expect(await days('')).toContainEqual(['Casual', 2026, 10]);
    expect(await days('?year=2026')).toEqual(await days(''));
    // Study has no days saved for 2027 yet, so this year's number is copied (BAL-5).
    expect(await days('?year=2027')).toEqual([
      ['Casual', 2027, 12],
      ['Sick', 2027, 14],
      ['Annual', 2027, 18],
      ['Study', 2027, 4],
    ]);
    for (const year of ['2025', '2028', 'soon', '']) {
      const answer = await list(`?year=${year}`);
      expect(answer.status).toBe(422);
      expect(answer.body.errors).toEqual([{ field: 'year', message: 'Choose 2026 or 2027.' }]);
    }
  });

  test('AC-25.1 applies a change of yearly days at once', async () => {
    await api.approved('shirin', '2027-01-10', '2027-01-12');
    const answer = await setCasual(12);
    expect([answer.status, answer.body.yearly_days]).toEqual([200, 12]);
    expect((await api.balance('shirin')).available).toBe(9);
    expect((await api.balance('shirin', 2026)).available).toBe(10);
  });

  test('AC-25.2 refuses yearly days below what an employee has used', async () => {
    await api.approved('shirin.akter', '2027-01-10', '2027-01-12');
    const answer = await setCasual(2);
    expect(answer.status).toBe(409);
    expect(answer.body.message).toBe(
      'These employees already use more days: Shirin Akter (3 days approved or pending)',
    );
    expect((await api.balance('shirin.akter')).yearly_days).toBe(10);
  });

  test('AC-25.3 counts pending days when lowering yearly days', async () => {
    await api.approved('shirin', '2027-01-10', '2027-01-12');
    await api.pending('shirin', '2027-01-17', '2027-01-18');
    expect((await setCasual(4)).status).toBe(409);
    expect((await setCasual(5)).status).toBe(200);
    expect((await api.balance('shirin')).available).toBe(0);
  });

  test('names every wrong field and only allows this year and the next', async () => {
    const answer = await setCasual(-1, 2028);
    expect(answer.status).toBe(422);
    expect(answer.body.errors).toEqual([
      { field: 'yearly_days', message: 'Enter a whole number of days from 0 to 366.' },
      { field: 'year', message: 'Yearly days can be set for 2026 or 2027 only.' },
    ]);
    expect((await setCasual(5, 'soon')).status).toBe(422);
    const missing = await api
      .as('nasrin')
      .put('/leave-types/99/entitlements/2027', { yearly_days: 1 });
    expect(missing.status).toBe(404);
  });
});
