import { screen, waitFor, within } from '@testing-library/react';
import { HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { button, expectAccessible, heading, open, shows } from './app';
import {
  balances,
  fail,
  leaveTypes,
  LINE_3,
  NASRIN,
  on,
  page,
  PEOPLE,
  request,
  SHIRIN,
} from './fake-api';

const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label);

describe('US-27 search', () => {
  test('AC-27.3 shows a clear message when a search finds no one', async () => {
    const calls = on('get /employees', ({ query }) => page(query.q ? [] : PEOPLE));
    const app = open('/employees', NASRIN);
    await shows('shirin@acme.test');
    await expectAccessible();
    await app.user.type(field('Employee name'), 'zzz{Enter}');
    await shows('No employees match zzz.');
    expect(calls.at(-1)?.query.q).toBe('zzz');
    // A name is personal, so it stays out of the page address.
    expect(app.address()).toBe('/employees');
    await app.user.clear(field('Employee name'));
    await app.user.click(button('Search'));
    await shows('shirin@acme.test');
  });

  test('searches all requests by name, and clears the search', async () => {
    on('get /leave-types', leaveTypes(2026));
    const calls = on('get /leave-requests', ({ query }) => page(query.q ? [] : [request()]));
    const app = open('/all-requests', NASRIN);
    await screen.findByRole('cell', { name: SHIRIN.name });
    expect(calls[0]?.query.mine).toBeUndefined();
    expect(screen.queryByRole('button', { name: /Cancel request/ })).toBeNull();
    await app.user.type(field('Employee name'), 'রুবেল{Enter}');
    await shows('No requests match these filters.');
    expect(calls.at(-1)?.query.q).toBe('রুবেল');
    expect(app.address()).toBe('/all-requests');
    await app.user.click(button('Clear filters'));
    await screen.findByRole('cell', { name: SHIRIN.name });
    expect(field('Employee name').value).toBe('');
    await expectAccessible();
  });

  test('says when no one has applied yet', async () => {
    on('get /leave-types', leaveTypes(2026));
    on('get /leave-requests', page([]));
    open('/all-requests', NASRIN);
    await shows('No requests yet. Requests appear here when employees apply.');
  });
});

describe('US-26 employees', () => {
  const start = async () => {
    on('get /employees', page(PEOPLE));
    on('get /teams', [LINE_3, { ...LINE_3, id: 2, name: 'Sewing Line 5' }]);
    const app = open('/employees', NASRIN);
    await shows('shirin@acme.test');
    return app;
  };

  test('adds an employee, with messages beside the fields', async () => {
    const app = await start();
    on('post /employees', fail(422, 'x', { name: 'Enter a name.', team_id: 'Choose a team.' }));
    await app.user.click(button('Add an employee'));
    expect(document.activeElement?.textContent).toBe('Add an employee');
    await screen.findByRole('option', { name: 'Sewing Line 5' });
    await expectAccessible();
    await app.user.selectOptions(field('Role'), 'Employee');
    await app.user.click(button('Save employee'));
    await screen.findByRole('combobox', { name: 'Team', description: 'Choose a team.' });
    expect(document.activeElement).toBe(field('Name'));

    const calls = on('post /employees', () => HttpResponse.json(PEOPLE[2], { status: 201 }));
    await app.user.type(field('Name'), 'শিরিন আক্তার');
    await app.user.type(field('Email'), 'shirin@acme.test');
    await app.user.type(field('Password'), 'long enough');
    await app.user.selectOptions(field('Team'), 'Sewing Line 5');
    await app.user.click(button('Save employee'));
    await shows('শিরিন আক্তার is saved.');
    expect(calls[0]?.body).toEqual({
      name: 'শিরিন আক্তার',
      email: 'shirin@acme.test',
      password: 'long enough',
      role: 'employee',
      team_id: 2,
    });
    expect(screen.queryByRole('button', { name: 'Save employee' })).toBeNull();
  });

  test('has no team field for the HR officer', async () => {
    const app = await start();
    const calls = on('post /employees', fail(409, 'An employee with this email already exists.'));
    await app.user.click(button('Add an employee'));
    await app.user.selectOptions(field('Role'), 'HR officer');
    expect(screen.queryByLabelText('Team')).toBeNull();
    await app.user.click(button('Save employee'));
    await shows('An employee with this email already exists.');
    expect(calls[0]?.body).toEqual({ role: 'hr_officer' });
    await app.user.click(button('Close'));
    expect(screen.queryByLabelText('Role')).toBeNull();
  });

  test('sends only what changed, and no team for a new HR officer', async () => {
    const app = await start();
    const calls = on('patch /employees/4', PEOPLE[2]);
    const edit = async () => app.user.click(button(`Edit ${SHIRIN.name}`));
    await edit();
    expect(screen.queryByLabelText('Password')).toBeNull();
    await screen.findByRole('option', { name: 'Sewing Line 5' });
    await app.user.selectOptions(field('Team'), 'Sewing Line 5');
    await app.user.click(button('Save employee'));
    await shows('is saved.');
    await edit();
    await app.user.selectOptions(field('Role'), 'HR officer');
    await app.user.click(button('Save employee'));
    await waitFor(() => expect(calls).toHaveLength(2));
    expect(calls.map((call) => call.body)).toEqual([
      { team_id: 2 },
      { role: 'hr_officer', team_id: null },
    ]);
  });

  test("opens an employee's balances", async () => {
    on('get /employees/4/balances', balances(2026));
    const app = await start();
    expect(screen.queryByRole('link', { name: `Balances of ${NASRIN.name}` })).toBeNull();
    await app.user.click(screen.getByRole('link', { name: `Balances of ${SHIRIN.name}` }));
    await heading(`Balances of ${SHIRIN.name}`);
    await shows('Days in 2026');
    await expectAccessible();
  });
});

describe('US-26 teams', () => {
  test('offers only line managers, from every page of employees', async () => {
    const farida = { ...PEOPLE[1]!, id: 3, name: 'Farida Yasmin' };
    on('get /employees', ({ query }) => page(query.page === '1' ? PEOPLE : [farida], 101));
    on('get /teams', [LINE_3]);
    const app = open('/teams', NASRIN);
    await shows('Sewing Line 3');
    await shows('first add them to an existing team');
    await app.user.click(button('Add a team'));
    const manager = await screen.findByLabelText<HTMLSelectElement>('Line manager');
    expect([...manager.options].map((option) => option.text)).toEqual([
      'Choose a line manager',
      'Kamal Hossain (now in Sewing Line 3)',
      'Farida Yasmin (now in Sewing Line 3)',
    ]);
    await expectAccessible();
    const refused = on('post /teams', fail(409, 'This line manager already leads a team.'));
    await app.user.type(field('Name'), 'Sewing Line 7');
    await app.user.selectOptions(manager, '2');
    await app.user.click(button('Save team'));
    await shows('This line manager already leads a team.');
    expect(refused[0]?.body).toEqual({ name: 'Sewing Line 7', manager_user_id: 2 });

    await app.user.click(button('Close'));
    await app.user.click(button('Edit Sewing Line 3'));
    const calls = on('patch /teams/1', { ...LINE_3, name: 'Line 3' });
    await app.user.selectOptions(await screen.findByLabelText('Line manager'), '3');
    await app.user.click(button('Save team'));
    await shows('Line 3 is saved.');
    expect(calls[0]?.body).toEqual({ manager_user_id: 3 });
  });
});

describe('US-24 and US-25 leave types', () => {
  const start = async () => {
    const calls = on('get /leave-types', ({ query }) =>
      query.year === '2027' ? leaveTypes(2027, [12, 14, 18]) : leaveTypes(2026),
    );
    const app = open('/leave-types', NASRIN);
    await screen.findByLabelText('Casual, 2027');
    return { app, calls };
  };

  test('shows and changes the days of this year and the next', async () => {
    const { app, calls } = await start();
    expect(calls.map((call) => call.query)).toEqual([{}, { year: '2027' }]);
    expect([field('Casual, 2026').value, field('Casual, 2027').value]).toEqual(['10', '12']);
    await expectAccessible();
    const message =
      'These employees already use more days: Shirin Akter (3 days approved or pending)';
    const refused = on('put /leave-types/1/entitlements/2027', fail(409, message));
    await app.user.clear(field('Casual, 2027'));
    await app.user.type(field('Casual, 2027'), '2{Enter}');
    const row = within(screen.getByLabelText('Casual, 2027').closest('td')!);
    await row.findByText(message);
    expect(field('Casual, 2027').value).toBe('2');
    expect(refused[0]?.body).toEqual({ yearly_days: 2 });

    on('put /leave-types/1/entitlements/2027', { ...leaveTypes(2027)[0]!, yearly_days: 5 });
    await app.user.type(field('Casual, 2027'), '{Backspace}5');
    await app.user.click(button('Save Casual, 2027'));
    await shows('Casual 2027: 5 days saved.');
  });

  test('sends what is not a number as typed, so the API explains it', async () => {
    const { app } = await start();
    const text = 'Enter a whole number of days from 0 to 366.';
    const calls = on('post /leave-types', fail(422, 'x', { yearly_days: text }));
    await app.user.type(field('Name'), 'Maternity');
    await app.user.type(field('Yearly days, from 2026'), '2.5');
    await app.user.click(button('Add leave type'));
    await shows(text);
    expect(calls[0]?.body).toEqual({ name: 'Maternity', yearly_days: '2.5' });
    on('post /leave-types', { id: 4, name: 'Maternity', year: 2026, yearly_days: 112 });
    await app.user.click(button('Add leave type'));
    await shows('Maternity is added.');
    expect(field('Name').value).toBe('');
  });

  test('explains an empty list', async () => {
    on('get /leave-types', []);
    open('/leave-types', NASRIN);
    await shows('No leave types yet. Add the first one below.');
  });
});
