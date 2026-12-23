import { screen, waitFor } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import {
  answer,
  fakeApi,
  farhana,
  LOST_RINA,
  MOVED,
  open,
  refuse,
  RINA,
  SUMI,
} from './fake-api.js';

const lead = `/leads/${RINA.id}`;
const move = `POST ${lead}/step`;
const button = (name: string) => screen.findByRole('button', { name });

describe('a lead', () => {
  test('shows its details and history', async () => {
    fakeApi({ [`GET ${lead}/history`]: answer([MOVED]) });
    open(lead);
    await screen.findByRole('heading', { name: 'Rina' });
    expect((await screen.findByTestId('history-entry')).textContent).toMatch(
      /^Karim moved Rina to Proposal sent, 3 Dec/,
    );
    expect(document.title).toBe('Rina - Leads and Pipeline');
    expect(document.activeElement?.textContent).toBe('Rina');
    expect(screen.getByRole('link', { name: '01711000000' }).getAttribute('href')).toBe(
      'tel:01711000000',
    );
    expect(screen.queryByText('Hand over')).toBeNull();
  });

  test('moves at once to Proposal sent', async () => {
    const api = fakeApi({ [move]: answer(RINA) });
    const user = open(lead);
    await user.click(await button('Proposal sent'));
    await screen.findByText('Moved to Proposal sent.');
    expect(api.to(move)[0]!.body).toEqual({ step: 'PROPOSAL_SENT' });
  });

  test('asks once before Won', async () => {
    const sentLead = { ...RINA, step: 'PROPOSAL_SENT', allowedSteps: ['WON', 'LOST'] };
    const api = fakeApi({ [`GET ${lead}`]: answer(sentLead), [move]: answer(RINA) });
    const user = open(lead);
    await user.click(await button('Won'));
    await screen.findByText('Mark Rina as Won? A closed lead cannot be changed.');
    await user.click(await button('Cancel'));
    expect(api.to(move)).toEqual([]);
    await user.click(await button('Won'));
    await user.click(await button('Mark as Won'));
    await screen.findByText('Moved to Won.');
    expect(api.to(move)[0]!.body).toEqual({ step: 'WON' });
  });

  test('asks why before Lost, and shows what is missing', async () => {
    const fields = [{ field: 'lostReason', message: 'Choose why.' }];
    const api = fakeApi({ [move]: refuse(422, 'INVALID_FIELDS', 'Some fields', { fields }) });
    const user = open(lead);
    await user.click(await button('Lost'));
    await user.click(await button('Mark as Lost'));
    await screen.findByText('Choose why.');
    expect(screen.queryByText('Some fields')).toBeNull();
    await user.selectOptions(
      screen.getByLabelText('Why was the lead lost?', { selector: 'select' }),
      'Other',
    );
    await user.type(screen.getByLabelText('Say why'), 'Moved abroad');
    api.replies[move] = answer(LOST_RINA);
    await user.click(await button('Mark as Lost'));
    await screen.findByText('Moved to Lost.');
    const other = { step: 'LOST', lostReason: 'OTHER', lostReasonText: 'Moved abroad' };
    expect(api.to(move)[1]!.body).toEqual(other);
  });

  test('shows a refused move and the lead as it is now', async () => {
    const api = fakeApi({ [move]: refuse(409, 'LEAD_CLOSED', 'This lead is closed, sorry.') });
    const user = open(lead);
    await screen.findByRole('heading', { name: 'Rina' });
    api.replies[`GET ${lead}`] = answer(LOST_RINA);
    await user.click(await button('Proposal sent'));
    await screen.findByText('This lead is closed.');
    expect(screen.getByRole('alert').textContent).toBe('This lead is closed, sorry.');
    expect(screen.getByText('Too expensive')).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Edit' })).toBeNull();
  });

  test('lets the owner give it to another salesperson', async () => {
    const handOver = `POST ${lead}/hand-over`;
    const given = { ...RINA, salesperson: SUMI };
    const api = fakeApi({ [handOver]: answer(given) });
    const user = open(lead, farhana);
    const choice = await screen.findByLabelText('Give this lead to');
    expect(screen.queryByRole('option', { name: 'Karim' })).toBeNull();
    await user.selectOptions(choice, 'Sumi');
    api.replies[`GET ${lead}`] = answer(given);
    await user.click(await button('Give lead'));
    await screen.findByText('Lead given to Sumi.');
    expect(api.to(handOver)[0]!.body).toEqual({ salespersonId: SUMI.id });
    await waitFor(() => expect(screen.getByTestId('lead-salesperson').textContent).toBe('Sumi'));
  });

  test('says when it is not found, with a way back', async () => {
    const missing = refuse(404, 'LEAD_NOT_FOUND', 'This lead was not found.');
    const api = fakeApi({ [`GET ${lead}`]: missing });
    open(lead);
    expect((await screen.findByRole('alert')).textContent).toContain('This lead was not found.');
    expect(screen.getByRole('link', { name: 'Go to the leads' })).toBeTruthy();
    expect(api.to(`GET ${lead}`)).toHaveLength(1);
  });
});
