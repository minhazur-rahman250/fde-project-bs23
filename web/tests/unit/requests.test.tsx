import { fireEvent, screen, waitFor } from '@testing-library/react';
import { HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { button, expectAccessible, heading, open, shows } from './app';
import {
  balances,
  decided,
  fail,
  KAMAL,
  leaveTypes,
  NASRIN,
  on,
  page,
  request,
  SHIRIN,
} from './fake-api';

beforeEach(() => void on('get /leave-types', leaveTypes(2026)));
const PERIOD = '7 Jan 2027 to 11 Jan 2027';

describe('US-14 my requests', () => {
  test('AC-14.4 shows what to do when there are no requests', async () => {
    on('get /leave-requests', page([]));
    const app = open('/my-requests', SHIRIN);
    await shows('No requests yet. Apply for leave.');
    await expectAccessible();
    await app.user.click(screen.getByRole('link', { name: 'Apply for leave' }));
    await heading('Apply for leave');
  });

  test('filters and sorts through the page address, and clears', async () => {
    const calls = on('get /leave-requests', ({ query }) =>
      page(query.status ? [] : [request(), decided('rejected', 'Busy week', { id: 8 })]),
    );
    const app = open('/my-requests', KAMAL);
    await shows('Kamal Hossain: Busy week');
    await expectAccessible();
    expect(calls[0]?.query).toEqual({
      mine: 'true',
      page: '1',
      page_size: '20',
      sort: '-created_at',
    });
    await app.user.selectOptions(screen.getByLabelText('Sort by'), 'Earliest start');
    await app.user.selectOptions(screen.getByLabelText('Leave type'), 'Sick');
    const from = screen.getByLabelText('From');
    // A half-typed year waits.
    fireEvent.change(from, { target: { value: '0202-01-01' } });
    fireEvent.change(from, { target: { value: '2027-01-01' } });
    fireEvent.change(screen.getByLabelText('To'), { target: { value: '2027-01-31' } });
    await app.user.selectOptions(screen.getByLabelText('Status'), 'Pending');
    await shows('No requests match these filters.');
    expect(app.address()).toBe(
      '/my-requests?status=pending&type=2&from=2027-01-01&to=2027-01-31&sort=start_date',
    );
    expect(calls.some((call) => call.query.from?.startsWith('0'))).toBe(false);
    await app.user.click(button('Clear filters'));
    await screen.findAllByRole('link', { name: PERIOD });
    expect(app.address()).toBe('/my-requests?sort=start_date');
  });

  test('pages, and opens the last page when one has become empty', async () => {
    const calls = on('get /leave-requests', ({ query }) =>
      page(Number(query.page) > 2 ? [] : [request({ id: Number(query.page) })], 25),
    );
    const app = open('/my-requests', SHIRIN);
    await shows('Page 1 of 2 (25 requests)');
    await app.user.click(button('Next'));
    await shows('Page 2 of 2');
    expect(app.address()).toBe('/my-requests?page=2');
    await app.go('/my-requests?page=9');
    await waitFor(() => expect(app.address()).toBe('/my-requests?page=2'));
    await shows('Page 2 of 2');
    expect(calls.map((call) => call.query.page)).toContain('9');
  });

  test('shows a refused filter', async () => {
    const text = 'The start of the range must be on or before its end.';
    on('get /leave-requests', fail(422, 'Some fields need attention.', { from: text }));
    open('/my-requests?from=2027-02-01&to=2027-01-01', SHIRIN);
    await shows(text);
  });
});

describe('US-13 cancel', () => {
  const ask = async () => {
    const app = open('/my-requests', SHIRIN);
    await screen.findByRole('link', { name: PERIOD });
    await app.user.click(button(`Cancel request, ${PERIOD}`));
    return app;
  };

  test('asks first, and Escape or No keeps the request', async () => {
    on('get /leave-requests', page([request()]));
    const calls = on('post /leave-requests/7/cancel', request({ status: 'cancelled' }));
    const app = await ask();
    expect(document.activeElement).toBe(button('No'));
    await expectAccessible();
    await app.user.keyboard('{Escape}');
    await waitFor(() => expect(document.activeElement).toBe(button(/^Cancel request/)));
    await app.user.keyboard('{Enter}');
    await app.user.click(button('No'));
    expect(screen.queryByText('Cancel this request?')).toBeNull();
    expect(calls).toEqual([]);
  });

  test('cancels after Yes and shows it in the row', async () => {
    on('get /leave-requests', page([request()]));
    on('post /leave-requests/7/cancel', request({ status: 'cancelled' }));
    const app = await ask();
    await app.user.click(button('Yes'));
    await shows('Request cancelled.');
    expect(screen.getByRole('link', { name: PERIOD }).closest('tr')?.textContent).toContain(
      'Cancelled',
    );
    expect(screen.queryByRole('button', { name: /^Cancel request/ })).toBeNull();
  });

  test('shows why it was refused and what the request is now', async () => {
    on('get /leave-requests', page([request()]));
    on('post /leave-requests/7/cancel', fail(409, 'Only pending requests can be cancelled.'));
    on('get /leave-requests/7', decided('approved'));
    const app = await ask();
    await app.user.click(button('Yes'));
    await shows('Only pending requests can be cancelled.');
    const row = screen.getByRole('link', { name: PERIOD }).closest('tr');
    expect(row?.textContent).toContain('Approved');
  });
});

describe('US-21 letter', () => {
  const NAME = `Download letter, ${PERIOD}`;

  test('downloads the letter of an approved request only', async () => {
    const files: { name: string; type: string }[] = [];
    let type = '';
    vi.stubGlobal(
      'URL',
      Object.assign(URL, {
        createObjectURL: (file: Blob) => ((type = file.type), 'blob:letter'),
        revokeObjectURL: () => undefined,
      }),
    );
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      files.push({ name: this.download, type });
    });
    on('get /leave-requests', page([decided('approved'), decided('rejected', 'No', { id: 8 })]));
    const calls = on(
      'get /leave-requests/7/letter',
      () => new HttpResponse('%PDF-', { headers: { 'content-type': 'application/pdf' } }),
    );
    const app = open('/my-requests', SHIRIN);
    await app.user.click(await screen.findByRole('button', { name: NAME }));
    await waitFor(() =>
      expect(files).toEqual([{ name: 'leave-letter-7.pdf', type: 'application/pdf' }]),
    );
    expect(calls[0]?.token).toBe('Bearer token-4');
    click.mockRestore();
    vi.unstubAllGlobals();
  });

  test('shows a failed letter beside its button', async () => {
    on('get /leave-requests', page([decided('approved')]));
    on('get /leave-requests/7/letter', fail(500, 'The letter could not be produced.'));
    const app = open('/my-requests', SHIRIN);
    await app.user.click(await screen.findByRole('button', { name: NAME }));
    await shows('The letter could not be produced.');
  });
});

describe('US-03 one request', () => {
  test('shows everything about it, with times in Dhaka', async () => {
    const parts = [
      { year: 2026, working_days: 4 },
      { year: 2027, working_days: 1 },
    ];
    on('get /leave-requests/7', decided('approved', 'Enjoy', { parts, working_days: 5 }));
    open('/requests/7', SHIRIN);
    await shows('5 working days (4 in 2026, 1 in 2027)');
    const text = document.body.textContent;
    for (const part of ['বোনের বিয়ে', '22 Dec 2026, 10:00', '23 Dec 2026, 02:30', 'Enjoy']) {
      expect(text).toContain(part);
    }
    await expectAccessible();
  });

  test('says when it was not found', async () => {
    on('get /leave-requests/99', fail(404, 'Not found.'));
    open('/requests/99', NASRIN);
    await shows('This record was not found.');
    expect(screen.getByRole('link', { name: 'Back to All requests' }).getAttribute('href')).toBe(
      '/all-requests',
    );
  });
});

describe('US-04 my balances', () => {
  test('shows last, this and next year', async () => {
    const calls = on('get /me/balances', ({ query }) => balances(Number(query.year ?? 2026)));
    const app = open('/my-balances', SHIRIN);
    await shows('Days in 2026');
    await expectAccessible();
    const year = screen.getByLabelText<HTMLSelectElement>('Year');
    expect([...year.options].map((option) => option.text)).toEqual(['2025', '2026', '2027']);
    await app.user.selectOptions(year, '2027');
    await shows('Days in 2027');
    expect(calls.at(-1)?.query).toEqual({ year: '2027' });
    const cells = screen.getAllByRole('row')[1]?.querySelectorAll('td') ?? [];
    expect([...cells].map((cell) => cell.textContent)).toEqual([
      'Casual',
      '10',
      '3',
      '2',
      '7',
      '5',
    ]);
  });
});
