import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import { rows, TestApi, badFields, NOT_FOUND } from './harness.js';

let api: TestApi;
beforeAll(async () => void (api = await TestApi.start()));
beforeEach(() => api.reset());
afterAll(() => api.stop());

const person = (changes: object = {}) => ({
  name: 'Test Person',
  email: `p${Math.random().toString(36).slice(2)}@acme.test`,
  password: 'Leave#2027',
  role: 'employee',
  team_id: 1,
  ...changes,
});
const hr = () => api.as('nasrin');

describe('US-26 employees and teams', () => {
  test('AC-26.1 adds an employee with a Bangla name to a team', async () => {
    const answer = await hr().post(
      '/employees',
      person({ name: '  রুবেল মিয়া ', email: 'Rubel2@acme.test' }),
    );
    expect(answer.status).toBe(201);
    expect(answer.body).toEqual({
      id: expect.any(Number),
      name: 'রুবেল মিয়া',
      email: 'rubel2@acme.test',
      role: 'employee',
      team: { id: 1, name: 'Sewing Line 3' },
    });
    await api.reset();
    const { id } = await api.pending('rubel2' as 'rubel', '2027-01-10', '2027-01-10');
    expect((await api.as('kamal').get(`/leave-requests/${id}`)).status).toBe(200);
  });

  test('AC-26.2 refuses a duplicate employee email', async () => {
    const answer = await hr().post('/employees', person({ email: 'RUBEL@acme.test' }));
    expect(answer.status).toBe(409);
    expect(answer.body.message).toBe('An employee with this email already exists.');
  });

  test('AC-26.3 refuses an employee with no name or a bad email', async () => {
    const answer = await hr().post('/employees', person({ name: ' ', email: 'rubel-at-acme' }));
    expect(answer.status).toBe(422);
    expect(badFields(answer.body)).toEqual(['name', 'email']);
  });

  test("AC-26.4 moves an employee's requests with their team", async () => {
    const { id } = await api.pending('rubel', '2027-01-10', '2027-01-10');
    const moved = await hr().patch(`/employees/${api.id('rubel')}`, { team_id: 2 });
    expect(moved.body.team).toEqual({ id: 2, name: 'Sewing Line 5' });
    expect((await api.as('farida').get(`/leave-requests/${id}`)).status).toBe(200);
    expect((await api.as('kamal').get(`/leave-requests/${id}`)).body).toEqual(NOT_FOUND);
    expect((await api.as('kamal').post(`/leave-requests/${id}/approve`)).status).toBe(404);
    expect((await api.as('farida').post(`/leave-requests/${id}/approve`)).status).toBe(200);
    await hr().patch(`/employees/${api.id('rubel')}`, { team_id: 1 });
  });

  test.each([
    [{ role: 'boss' }, 'role'],
    [{ team_id: null }, 'team_id'],
    [{ team_id: 999 }, 'team_id'],
    [{ role: 'hr_officer' }, 'team_id'],
    [{ password: 'short' }, 'password'],
    // 30 Bangla letters are 90 bytes, more than bcrypt reads.
    [{ password: 'ক'.repeat(30) }, 'password'],
    [{ name: 'a\0b' }, 'name'],
    [{ name: 'x'.repeat(101) }, 'name'],
  ])('refuses %j', async (changes, field) => {
    const answer = await hr().post('/employees', person(changes));
    expect(answer.status).toBe(422);
    expect(badFields(answer.body)).toEqual([field]);
  });

  test('keeps a team lead in role and team until the team has another manager', async () => {
    const kamal = `/employees/${api.id('kamal')}`;
    for (const change of [{ role: 'employee' }, { team_id: 2 }]) {
      const answer = await hr().patch(kamal, change);
      expect(answer.status).toBe(409);
      expect(answer.body.message).toBe('Give Sewing Line 3 another line manager first.');
    }
    expect((await hr().patch(kamal, { name: 'Kamal Hossain' })).status).toBe(200);
  });

  test('creates a team, moves its new manager into it, and hands a team over', async () => {
    const manager = (await hr().post('/employees', person({ role: 'line_manager' }))).body;
    const team = await hr().post('/teams', { name: 'Cutting', manager_user_id: manager.id });
    expect(team.status).toBe(201);
    expect(team.body.manager.id).toBe(manager.id);
    const again = await hr().post('/teams', { name: 'Cutting 2', manager_user_id: manager.id });
    expect([again.status, again.body.message]).toEqual([
      409,
      'This line manager already leads a team.',
    ]);
    const second = (await hr().post('/employees', person({ role: 'line_manager' }))).body;
    const same = await hr().post('/teams', { name: 'CUTTING', manager_user_id: second.id });
    expect([same.status, same.body.message]).toEqual([
      409,
      'A team with this name already exists.',
    ]);
    const handed = await hr().patch(`/teams/${team.body.id}`, { manager_user_id: second.id });
    expect(handed.body.manager.id).toBe(second.id);
    const found = await hr().get('/employees?q=Test Person&page_size=100');
    const moved = found.body.items.find((item) => item.id === second.id)!;
    expect(moved.team.name).toBe('Cutting');
    expect((await hr().patch(`/employees/${manager.id}`, { role: 'employee' })).status).toBe(200);
    expect(rows(await hr().get('/teams')).map((t) => t.name)).toContain('Cutting');
  });

  test('refuses a team manager who is not a line manager', async () => {
    for (const manager_user_id of [api.id('shirin'), 9999, 'x']) {
      const answer = await hr().post('/teams', { name: 'Finishing', manager_user_id });
      expect([answer.status, badFields(answer.body)]).toEqual([422, ['manager_user_id']]);
    }
    expect((await hr().patch('/teams/999', { name: 'X' })).status).toBe(404);
    expect((await hr().patch('/employees/9999', { name: 'X' })).status).toBe(404);
  });
});

describe('US-27 search', () => {
  const names = async (q: string) => {
    const answer = await hr().get(`/employees?q=${encodeURIComponent(q)}`);
    return answer.body.items.map((item) => item.name);
  };

  test('AC-27.1 finds an employee by a Bangla name', async () => {
    expect(await names('শিরিন')).toEqual(['শিরিন আক্তার']);
  });

  test('AC-27.2 finds an employee by part of an English name ignoring case', async () => {
    expect(await names('akter')).toEqual(['Shirin Akter']);
  });

  test('AC-27.4 refuses employee search by a line manager', async () => {
    expect((await api.as('kamal').get('/employees?q=a')).status).toBe(403);
  });

  test('takes search wildcards as plain text and refuses an empty search', async () => {
    expect(await names('%')).toEqual([]);
    expect(await names('_')).toEqual([]);
    expect((await hr().get('/employees?q=')).status).toBe(422);
    expect((await hr().get('/employees?page=0&page_size=101')).body.errors).toHaveLength(2);
  });
});
