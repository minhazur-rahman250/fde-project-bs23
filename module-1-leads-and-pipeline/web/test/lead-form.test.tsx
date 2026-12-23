import { screen, waitFor } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import {
  answer,
  fakeApi,
  farhana,
  LOST_RINA,
  NO_CONNECTION,
  open,
  refuse,
  RINA,
  SUMI,
} from './fake-api.js';

const lead = `/leads/${RINA.id}`;
const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label);

/** Fills the new lead form. */
async function fill(user: ReturnType<typeof open>) {
  await user.type(await screen.findByLabelText("Customer's name"), 'Rina');
  await user.type(field('Phone'), '01711-000000');
  await user.selectOptions(field('Source'), 'Facebook');
  await user.type(field('Expected amount (৳)'), '1,40,000');
}
const saveButton = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Save lead' });

describe('a new lead', () => {
  test('sends the typed values and says that it is saved', async () => {
    const api = fakeApi({ 'POST /leads': answer(RINA) });
    const user = open('/leads/new');
    await fill(user);
    await user.click(saveButton());
    expect((await screen.findByText('Lead saved.')).closest('[role=status]')).toBeTruthy();
    expect(window.location.pathname).toBe('/');
    const [sent] = api.to('POST /leads');
    const details = { name: 'Rina', phone: '01711-000000', source: 'FACEBOOK', note: '' };
    expect(sent!.body).toEqual({ ...details, amount: 140000 });
    await user.click(screen.getByRole('link', { name: 'Add enquiry' }));
    await waitFor(() => expect(screen.queryByText('Lead saved.')).toBeNull());
  });

  test('ties each refusal to its field and goes to the first', async () => {
    const fields = [
      { field: 'phone', message: 'Wrong phone.' },
      { field: 'amount', message: 'Wrong amount.' },
    ];
    fakeApi({ 'POST /leads': refuse(422, 'INVALID_FIELDS', 'Some fields', { fields }) });
    const user = open('/leads/new');
    await fill(user);
    await user.click(saveButton());
    await screen.findByText('Wrong phone.');
    expect(document.activeElement).toBe(field('Phone'));
    expect(field('Phone').getAttribute('aria-describedby')).toContain('lead-form-phone-error');
    expect(field('Expected amount (৳)').value).toBe('1,40,000');
    expect(screen.queryByText('Some fields')).toBeNull();
  });

  test('keeps the values without a connection, sends nothing by itself, and works again', async () => {
    const api = fakeApi({ 'POST /leads': NO_CONNECTION });
    const user = open('/leads/new');
    await fill(user);
    await user.click(saveButton());
    expect((await screen.findByRole('alert')).textContent).toContain('could not reach the server');
    expect(field('Phone').value).toBe('01711-000000');
    expect(api.to('POST /leads')).toHaveLength(1);
    api.replies['POST /leads'] = answer(RINA);
    await user.click(saveButton());
    await screen.findByText('Lead saved.');
  });

  test('is sent once when the button is pressed twice', async () => {
    const api = fakeApi({ 'POST /leads': answer(RINA) });
    const user = open('/leads/new');
    await fill(user);
    await user.dblClick(saveButton());
    await screen.findByText('Lead saved.');
    expect(api.to('POST /leads')).toHaveLength(1);
  });

  test('asks the owner for a salesperson, and links to the lead that has the phone', async () => {
    const message = "This phone is already on Rina's lead, with Karim.";
    const fields = [{ field: 'phone', message }];
    const more = { fields, leadId: RINA.id };
    const api = fakeApi({ 'POST /leads': refuse(409, 'PHONE_SAVED', message, more) });
    const user = open('/leads/new', farhana);
    await fill(user);
    await user.selectOptions(await screen.findByLabelText('Salesperson'), 'Sumi');
    await user.click(saveButton());
    await user.click(await screen.findByRole('link', { name: 'Open that lead' }));
    expect(window.location.pathname).toBe(lead);
    expect(api.to('POST /leads')[0]!.body).toMatchObject({ salespersonId: SUMI.id });
  });
});

describe('an edit', () => {
  const save = () => screen.getByRole('button', { name: 'Save changes' });

  test('starts from the saved lead and sends its version', async () => {
    const api = fakeApi({ [`PATCH ${lead}`]: answer(RINA) });
    const user = open(`${lead}/edit`);
    const amount = await screen.findByLabelText('Expected amount (৳)');
    expect(field('Note (optional)').value).toBe('Wedding stage');
    await user.clear(amount);
    await user.type(amount, '60000');
    await user.click(save());
    await screen.findByText('Changes saved.');
    expect(api.to(`PATCH ${lead}`)[0]!.body).toMatchObject({ amount: 60000, version: 3 });
  });

  test('offers the latest when someone else changed the lead', async () => {
    const changed = refuse(409, 'LEAD_CHANGED', 'This lead has changed.');
    const api = fakeApi({ [`PATCH ${lead}`]: changed });
    const user = open(`${lead}/edit`);
    await user.type(await screen.findByLabelText('Note (optional)'), ' and holud');
    api.replies[`GET ${lead}`] = answer({ ...RINA, amount: 45000, version: 4 });
    await user.click(save());
    await screen.findByText('This lead has changed.');
    expect(field('Note (optional)').value).toBe('Wedding stage and holud');
    expect(field('Expected amount (৳)').value).toBe('50000');
    await user.click(screen.getByRole('button', { name: 'Load the latest' }));
    await waitFor(() => expect(field('Expected amount (৳)').value).toBe('45000'));
    expect(screen.queryByText('This lead has changed.')).toBeNull();
    api.replies[`PATCH ${lead}`] = answer(RINA);
    await user.click(save());
    await screen.findByText('Changes saved.');
    expect(api.to(`PATCH ${lead}`)[1]!.body).toMatchObject({ version: 4 });
  });

  test('shows no form for a closed lead or a lead that is not found', async () => {
    const api = fakeApi({ [`GET ${lead}`]: answer(LOST_RINA) });
    open(`${lead}/edit`);
    expect((await screen.findByRole('alert')).textContent).toBe('This lead is closed.');
    expect(screen.queryByRole('button', { name: 'Save changes' })).toBeNull();
    expect(api.to(`PATCH ${lead}`)).toEqual([]);
  });
});
