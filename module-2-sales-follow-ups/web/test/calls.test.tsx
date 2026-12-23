import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import {
  answer,
  CALL,
  callsOf,
  fakeApi,
  JAMIL,
  open,
  pageOf,
  rahim,
  refuse,
  SCHOOL,
  SUMI,
  wrong,
} from './fake-api.js';

const DONE_CALL = {
  ...CALL,
  state: 'DONE',
  list: null,
  outcome: 'They want 100 M and 50 L',
} as const;
const lastList = (api: ReturnType<typeof fakeApi>) =>
  new URLSearchParams(api.to('GET /calls').at(-1)!.query);

describe('my calls', () => {
  test('opens the most urgent list that has calls', async () => {
    const api = fakeApi({ 'GET /calls': callsOf([CALL], { UPCOMING: 1, DONE_THIS_WEEK: 4 }) });
    open('/');
    const tab = await screen.findByTestId('calls-tab-UPCOMING');
    expect(tab.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByTestId('calls-tab-DONE_THIS_WEEK').textContent).toBe('4 Done this week');
    await waitFor(() => expect(lastList(api).get('list')).toBe('UPCOMING'));
  });

  test('changes the list with a press', async () => {
    const api = fakeApi();
    const user = open('/?list=TODAY&page=1');
    await user.click(await screen.findByTestId('calls-tab-OVERDUE'));
    await waitFor(() => expect(lastList(api).get('list')).toBe('OVERDUE'));
    expect(window.location.search).toBe('?list=OVERDUE');
  });

  test('goes back to the last page when a page is gone', async () => {
    const items = answer({ ...bodyOf(callsOf([CALL])), page: 3, total: 21 });
    fakeApi({ 'GET /calls': items });
    open('/?list=TODAY&page=3');
    await waitFor(() => expect(window.location.search).toBe('?list=TODAY&page=2'));
  });
  const bodyOf = (reply: ReturnType<typeof answer>) => (reply as { body: object }).body;
});

describe('actions on a call', () => {
  test.each([
    ['done', 'finish-form', 'whatHappened', 'They want 50', 'The call is done.'],
    ['cancel', 'cancel-form', 'reason', 'School closed', 'The call is cancelled.'],
  ])('%s asks for words, keeps them when refused, and says when it worked', async (...row) => {
    const [action, form, field, words, done] = row;
    const route = `POST /calls/${CALL.id}/${action}`;
    const api = fakeApi({ [route]: wrong(field, 'REQUIRED') });
    const user = open('/?list=UPCOMING');
    await user.click(await screen.findByTestId(`call-card-${action}`));
    const text = await screen.findByTestId<HTMLTextAreaElement>(`${form}-text`);
    await user.click(screen.getByTestId(`${form}-submit`));
    await screen.findByText('Fill this in.');
    expect(document.activeElement).toBe(text);
    api.replies[route] = answer(DONE_CALL);
    await user.type(text, words);
    await user.dblClick(screen.getByTestId(`${form}-submit`));
    await screen.findByText(done);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(api.to(route).map(({ body }) => body)).toEqual([{ [field]: '' }, { [field]: words }]);
  });

  test('a move keeps the old time and needs a date', async () => {
    const route = `POST /calls/${CALL.id}/move`;
    const api = fakeApi({ [route]: wrong('date', 'IN_PAST') });
    const user = open('/?list=UPCOMING');
    await user.click(await screen.findByTestId('call-card-move'));
    expect(screen.getByLabelText<HTMLInputElement>('Time').value).toBe('11:00');
    await user.type(screen.getByLabelText('Why is it moved?'), 'The school asked');
    await user.click(screen.getByTestId('move-form-inOneWeek'));
    const date = screen.getByLabelText<HTMLInputElement>('Date');
    expect(date.value).toMatch(/^\d{4}-\d\d-\d\d$/);
    await user.click(screen.getByTestId('move-form-submit'));
    await screen.findByText('This time is in the past.');
    expect(api.to(route)[0]!.body).toEqual({
      date: date.value,
      time: '11:00',
      reason: 'The school asked',
    });
    await user.click(screen.getByTestId('dialog-cancel'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  test('a taken time names the call in the way', async () => {
    const clash = { dueAt: CALL.dueAt, lead: { id: JAMIL.id, name: 'Green Club' } };
    fakeApi({
      [`POST /leads/${SCHOOL.id}/calls`]: refuse(409, 'TIME_TAKEN', { clashes: [clash] }),
    });
    const user = open(`/leads/${SCHOOL.id}`);
    await user.click(await screen.findByTestId('lead-plan-call'));
    await user.click(screen.getByLabelText('Meeting'));
    await user.click(screen.getByTestId('plan-form-submit'));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('There is already a call at this time');
    expect(within(alert).getByRole('listitem').textContent).toMatch(/^Green Club, Sun 13 Dec/);
  });
});

describe('a finished call', () => {
  test('shows its result, and nothing to press', async () => {
    fakeApi({ [`GET /leads/${SCHOOL.id}/calls`]: pageOf([DONE_CALL]) });
    open(`/leads/${SCHOOL.id}`);
    const card = await screen.findByTestId('call-card');
    expect(card.textContent).toContain('They want 100 M and 50 L');
    expect(within(card).queryByRole('button')).toBeNull();
  });
});

describe('the manager', () => {
  test('opens the calls behind a number', async () => {
    const rows = [
      { salesperson: JAMIL, overdue: 4, done: 6 },
      { salesperson: SUMI, overdue: 0, done: 11 },
    ];
    const api = fakeApi({ 'GET /numbers': answer(rows), 'GET /calls': callsOf([CALL]) });
    const user = open('/', rahim);
    await screen.findByRole('link', { name: 'Done this week: 17. Everyone' });
    await user.click(screen.getByRole('link', { name: 'Overdue: 4. Jamil' }));
    await screen.findByRole('heading', { level: 1, name: 'Calls' });
    expect(Object.fromEntries(lastList(api))).toEqual({
      list: 'OVERDUE',
      salespersonId: JAMIL.id,
      page: '1',
    });
    const filter = await screen.findByLabelText<HTMLSelectElement>('Salesperson');
    await waitFor(() => expect(filter.value).toBe(JAMIL.id));
    expect(screen.queryByTestId('call-card-done')).toBeNull();
    await user.selectOptions(filter, 'Everyone');
    await waitFor(() => expect(lastList(api).has('salespersonId')).toBe(false));
  });

  test('is told when the team is empty', async () => {
    fakeApi();
    open('/', rahim);
    await screen.findByText('No salespeople yet.');
  });
});
