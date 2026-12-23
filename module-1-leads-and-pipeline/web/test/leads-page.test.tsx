import { act, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { fakeApi, farhana, NO_CONNECTION, open, pageOf, RINA, SUMI } from './fake-api.js';
import { screenSize } from './setup.js';

const lastQuery = (api: ReturnType<typeof fakeApi>) => api.to('GET /leads').at(-1)!.query;

describe('the leads page', () => {
  test('shows that it is loading, then the totals and leads', async () => {
    fakeApi({});
    open('/');
    expect(screen.getByText('Loading…')).toBeTruthy();
    const row = await screen.findByTestId('lead-list-item');
    for (const text of ['Rina', '01711000000', '৳ 50,000', '2 Dec 2026', 'Karim', 'Waiting']) {
      expect(within(row).getByText(text)).toBeTruthy();
    }
    const total = await screen.findByTestId('step-totals-PROPOSAL_SENT');
    expect(total.textContent).toBe('Proposal sent 3 leads ৳ 1,40,000');
    expect(screen.queryByLabelText('Salesperson')).toBeNull();
  });

  test('uses cards on a phone', async () => {
    screenSize.isWide = false;
    fakeApi({});
    open('/');
    const card = await screen.findByTestId('lead-list-item');
    expect(card.tagName).toBe('LI');
    expect(card.textContent).toContain('Came in 2 Dec 2026');
    expect(screen.queryByRole('table')).toBeNull();
  });

  test('searches after a pause, from page 1', async () => {
    const api = fakeApi({ 'GET /leads': pageOf([RINA], 45) });
    const user = open('/?page=2');
    await screen.findByText('Page 2 of 3');
    const before = window.history.length;
    await user.type(screen.getByLabelText('Search name or phone'), 'rina');
    await waitFor(() => expect(lastQuery(api)).toBe('?q=rina&page=1'));
    expect(window.location.search).toBe('?q=rina');
    expect(window.history.length).toBe(before);
    expect(api.to('GET /leads').length).toBeLessThan(6);
  });

  test('filters by step and Waiting, and takes a filter off again', async () => {
    const api = fakeApi({});
    const user = open('/');
    const won = await screen.findByTestId('step-totals-WON');
    await user.click(won);
    await waitFor(() => expect(lastQuery(api)).toBe('?step=WON&page=1'));
    expect(won.getAttribute('aria-pressed')).toBe('true');
    await user.click(won);
    await user.click(screen.getByLabelText('Waiting only'));
    await waitFor(() => expect(lastQuery(api)).toBe('?waiting=true&page=1'));
  });

  test('lets the owner filter by salesperson', async () => {
    const api = fakeApi({});
    const user = open('/', farhana);
    await screen.findByRole('option', { name: 'Sumi' });
    await user.selectOptions(screen.getByLabelText('Salesperson'), 'Sumi');
    await waitFor(() => expect(lastQuery(api)).toBe(`?salespersonId=${SUMI.id}&page=1`));
  });

  test('says when nothing matches, and clears the search and filters', async () => {
    fakeApi({ 'GET /leads': pageOf([]) });
    const user = open('/?q=zzz&step=WON');
    await screen.findByText('No leads match.');
    await user.click(screen.getByRole('button', { name: 'Clear search and filters' }));
    expect(await screen.findByText('Add your first enquiry.')).toBeTruthy();
    expect(window.location.search).toBe('');
    expect(screen.getByLabelText<HTMLInputElement>('Search name or phone').value).toBe('');
  });

  test('follows Back and Forward', async () => {
    fakeApi({});
    const user = open('/?q=rina');
    await user.click(await screen.findByTestId('step-totals-NEW'));
    expect(window.location.search).toBe('?q=rina&step=NEW');
    act(() => window.history.back());
    await waitFor(() => expect(window.location.search).toBe('?q=rina'));
  });

  test('turns pages, and leaves a page that is past the end', async () => {
    const api = fakeApi({ 'GET /leads': pageOf([RINA], 45) });
    const user = open('/?page=9');
    await screen.findByText('Page 3 of 3');
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Next' }).disabled).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Previous' }));
    await waitFor(() => expect(lastQuery(api)).toBe('?page=2'));
  });

  test('tries a failed read once more, then offers to try again', async () => {
    const api = fakeApi({ 'GET /leads': NO_CONNECTION });
    const user = open('/');
    const alert = await screen.findByRole('alert', {}, { timeout: 3000 });
    expect(alert.textContent).toContain('could not reach the server');
    expect(api.to('GET /leads')).toHaveLength(2);
    api.replies['GET /leads'] = pageOf([RINA]);
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Rina')).toBeTruthy();
  });

  test('shows a name that holds HTML as plain text', async () => {
    const name = '<img src=x onerror=alert(1)>';
    fakeApi({ 'GET /leads': pageOf([{ ...RINA, name }]) });
    open('/');
    expect((await screen.findByRole('link', { name })).textContent).toBe(name);
    expect(document.querySelector('img')).toBeNull();
  });

  test('shows a way back when a page has a fault', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    fakeApi({ 'GET /leads': pageOf([{ ...RINA, cameInAt: 'not a date' }]) });
    open('/');
    expect((await screen.findByRole('alert')).textContent).toContain('Something went wrong');
    vi.mocked(console.error).mockClear();
  });

  test('says when an address does not exist', async () => {
    fakeApi({});
    open('/prices');
    expect(await screen.findByRole('heading', { name: 'This page was not found.' })).toBeTruthy();
  });
});
