import { screen, waitFor } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import {
  answer,
  DONE,
  fakeApi,
  GIVEN,
  JAMIL,
  open,
  pageOf,
  rahim,
  refuse,
  SCHOOL,
  wrong,
} from './fake-api.js';

const lastQuery = (api: ReturnType<typeof fakeApi>) =>
  Object.fromEntries(new URLSearchParams(api.to('GET /leads').at(-1)!.query));

describe('the leads', () => {
  test('are searched after a pause, and shown again when the search is cleared', async () => {
    const api = fakeApi({ 'GET /leads': pageOf([]) });
    const user = open('/leads?page=2');
    await user.type(await screen.findByLabelText('Search name or phone'), 'zz');
    await screen.findByText('No leads match.');
    expect(lastQuery(api)).toEqual({ q: 'zz', page: '1' });
    expect(api.to('GET /leads').some(({ query }) => /q=z(&|$)/.test(query))).toBe(false);
    await user.click(screen.getByTestId('leads-clear'));
    await screen.findByText('No leads yet.');
    expect(screen.getByLabelText<HTMLInputElement>('Search name or phone').value).toBe('');
  });

  test('are paged', async () => {
    const api = fakeApi({ 'GET /leads': pageOf([SCHOOL], 25) });
    const user = open('/leads');
    await screen.findByText('Page 1 of 2');
    api.replies['GET /leads'] = pageOf([{ ...SCHOOL, nextCallAt: null }], 25, 2);
    await user.click(screen.getByTestId('pagination-next'));
    await screen.findByText('Page 2 of 2');
    expect(screen.getByTestId('lead-row').textContent).toContain('No call planned');
    expect(screen.getByTestId('pagination-next').hasAttribute('disabled')).toBe(true);
    await user.click(screen.getByTestId('pagination-previous'));
    await waitFor(() => expect(lastQuery(api)).toEqual({ page: '1' }));
  });

  test('can be filtered by the manager', async () => {
    const api = fakeApi();
    const user = open('/leads', rahim);
    await screen.findByRole('option', { name: 'Jamil' });
    await user.selectOptions(screen.getByLabelText('Salesperson'), 'Jamil');
    await waitFor(() => expect(lastQuery(api)).toEqual({ salespersonId: JAMIL.id, page: '1' }));
  });
});

describe('a lead form', () => {
  test('sends what the manager typed and chose', async () => {
    const api = fakeApi({ 'POST /leads': answer(SCHOOL) });
    const user = open('/leads/new', rahim);
    await user.type(await screen.findByLabelText("Customer's name"), 'the school');
    await screen.findByRole('option', { name: 'Jamil' });
    await user.selectOptions(screen.getByLabelText('Salesperson'), 'Jamil');
    await user.click(screen.getByTestId('lead-form-submit'));
    await screen.findByText('The lead is saved.');
    expect(window.location.pathname).toBe(`/leads/${SCHOOL.id}`);
    expect(api.to('POST /leads')[0]!.body).toEqual({
      name: 'the school',
      phone: '',
      note: '',
      salespersonId: JAMIL.id,
    });
  });

  test('shows what is wrong beside its field', async () => {
    fakeApi({ 'POST /leads': wrong('phone', 'NOT_A_PHONE') });
    const user = open('/leads/new');
    const phone = await screen.findByLabelText('Phone');
    await user.click(screen.getByTestId('lead-form-submit'));
    await screen.findByText(/Enter a Bangladesh phone number/);
    expect(document.activeElement).toBe(phone);
    expect(phone.getAttribute('aria-describedby')).toBe(
      'lead-form-phone-hint lead-form-phone-error',
    );
  });

  test('can load the latest after someone else changed the lead', async () => {
    const route = `PATCH /leads/${SCHOOL.id}`;
    const api = fakeApi({ [route]: refuse(409, 'LEAD_CHANGED') });
    const user = open(`/leads/${SCHOOL.id}/edit`);
    const note = await screen.findByLabelText<HTMLTextAreaElement>('What do they want?');
    await user.type(note, ' more');
    await user.click(screen.getByTestId('lead-form-submit'));
    api.replies[`GET /leads/${SCHOOL.id}`] = answer({ ...SCHOOL, note: '200 shirts', version: 4 });
    await user.click(await screen.findByTestId('lead-form-load-latest'));
    await waitFor(() => expect(note.value).toBe('200 shirts'));
    api.replies[route] = answer(SCHOOL);
    await user.click(screen.getByTestId('lead-form-submit'));
    await screen.findByText('The lead is saved.');
    expect(api.to(route).at(-1)!.body).toMatchObject({ note: '200 shirts', version: 4 });
  });
});

describe('a lead', () => {
  test('that does not exist leads back to the first page', async () => {
    fakeApi({ [`GET /leads/${SCHOOL.id}`]: refuse(404, 'NOT_FOUND') });
    open(`/leads/${SCHOOL.id}`);
    expect((await screen.findByRole('alert')).textContent).toContain('This was not found.');
  });

  test('shows its history with what an edit changed', async () => {
    const edited = {
      ...GIVEN,
      kind: 'LEAD_EDITED',
      changes: [{ field: 'note', from: '150 shirts', to: '200 shirts' }],
    };
    fakeApi({ [`GET /leads/${SCHOOL.id}/history`]: pageOf([edited]) });
    open(`/leads/${SCHOOL.id}`);
    await screen.findByText('Note: 150 shirts → 200 shirts');
  });

  test('is handed over only to another active salesperson', async () => {
    const route = `POST /leads/${SCHOOL.id}/hand-over`;
    const api = fakeApi({ [route]: answer({ ...SCHOOL, salesperson: JAMIL }) });
    const user = open(`/leads/${SCHOOL.id}`, rahim);
    await user.click(await screen.findByTestId('lead-hand-over'));
    await screen.findByRole('option', { name: 'Jamil' });
    expect(screen.queryByRole('option', { name: 'Sumi' })).toBeNull();
    await user.selectOptions(screen.getByLabelText('Give to'), 'Jamil');
    await user.click(screen.getByTestId('hand-over-submit'));
    await screen.findByText('The lead is handed over.');
    expect(api.to(route)[0]!.body).toEqual({ salespersonId: JAMIL.id });
  });
});

describe('salespeople', () => {
  test('are deactivated after a question, and a refusal is explained', async () => {
    const route = `POST /salespeople/${JAMIL.id}/deactivate`;
    const api = fakeApi({ [route]: refuse(409, 'HAS_PLANNED_CALLS', { plannedCalls: 1 }) });
    const user = open('/salespeople', rahim);
    await user.click(await screen.findByRole('button', { name: 'Deactivate: Jamil' }));
    await screen.findByText('Deactivate Jamil? They are signed out at once.');
    await user.click(screen.getByTestId('deactivate-submit'));
    await screen.findByText('Hand over their planned calls first.');
    api.replies[route] = DONE;
    api.replies['GET /salespeople'] = answer([
      { ...JAMIL, email: 'jamil@acme.test', active: false, plannedCalls: 0 },
    ]);
    await user.click(screen.getByTestId('deactivate-submit'));
    await screen.findByText('Inactive');
    api.replies[`POST /salespeople/${JAMIL.id}/activate`] = DONE;
    await user.click(screen.getByRole('button', { name: 'Activate: Jamil' }));
    await screen.findByText('The salesperson is activated.');
  });

  test('are added, unless the email is used', async () => {
    const api = fakeApi({ 'POST /salespeople': refuse(409, 'EMAIL_USED') });
    const user = open('/salespeople', rahim);
    await user.click(await screen.findByTestId('salespeople-add'));
    await user.type(screen.getByLabelText('Name'), 'Tania');
    await user.click(screen.getByTestId('salesperson-form-submit'));
    await screen.findByText('Another account has this email.');
    api.replies['POST /salespeople'] = answer({ ...JAMIL, name: 'Tania' });
    await user.type(screen.getByLabelText('Email'), 'tania@acme.test');
    await user.type(screen.getByLabelText('First password'), 'Cotton&Thread7{Enter}');
    await screen.findByText('The salesperson is added.');
    expect(api.to('POST /salespeople').at(-1)!.body).toEqual({
      name: 'Tania',
      email: 'tania@acme.test',
      password: 'Cotton&Thread7',
    });
  });
});
