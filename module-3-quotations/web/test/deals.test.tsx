import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import {
  answer,
  AT,
  dealsOf,
  fakeApi,
  farida,
  HASAN,
  listed,
  open,
  pageOf,
  RAFIQ,
  refuse,
  SAVED,
  SENT,
  SOFA,
  wrong,
} from './fake-api.js';

const lastQuery = (api: ReturnType<typeof fakeApi>, route = 'GET /deals') =>
  Object.fromEntries(new URLSearchParams(api.to(route).at(-1)!.query));

describe('the deals', () => {
  test('are searched after a pause, and shown again when the search is cleared', async () => {
    const api = fakeApi({ 'GET /deals': dealsOf([]) });
    const user = open('/?page=2');
    await user.type(await screen.findByLabelText('Search name or phone'), 'zz');
    await screen.findByText('No deals match.');
    expect(lastQuery(api)).toEqual({ q: 'zz', page: '1' });
    expect(api.to('GET /deals').some(({ query }) => /q=z(&|$)/.test(query))).toBe(false);
    await user.click(screen.getByTestId('deals-clear'));
    await screen.findByText('No deals yet.');
    expect(screen.getByLabelText<HTMLInputElement>('Search name or phone').value).toBe('');
  });

  test('are paged, and filtered by stage', async () => {
    const api = fakeApi({ 'GET /deals': dealsOf([listed], 25) });
    const user = open('/');
    await screen.findByText('Page 1 of 2');
    api.replies['GET /deals'] = dealsOf([{ ...listed, latest: null }], 25, 2);
    await user.click(screen.getByTestId('pagination-next'));
    await screen.findByText('Page 2 of 2');
    expect(screen.getByTestId('deal-row').textContent).toMatch(/Expected ৳\s80,000/);
    await user.click(screen.getByTestId('deals-stage-NEW'));
    await waitFor(() => expect(lastQuery(api)).toEqual({ stage: 'NEW', page: '1' }));
    expect(screen.getByTestId('deals-stage-NEW').getAttribute('aria-pressed')).toBe('true');
  });

  test('of one month can be widened to all months', async () => {
    const api = fakeApi();
    const user = open('/deals?stage=WON&wonIn=2026-11', farida);
    await screen.findByText('Won in Nov 2026');
    await screen.findByText('Rafiq');
    expect(lastQuery(api)).toEqual({ stage: 'WON', wonIn: '2026-11', page: '1' });
    await user.click(screen.getByTestId('deals-all-months'));
    await waitFor(() => expect(lastQuery(api)).toEqual({ stage: 'WON', page: '1' }));
  });
});

describe('the month', () => {
  test('can be an earlier one, and lists what waits', async () => {
    const waiting = {
      id: SENT.id,
      number: 1,
      total: 1_80_000,
      askedAt: '2026-12-01T05:00:00.000Z',
      deal: { id: HASAN.id, customer: 'Green Valley Office' },
      salesperson: RAFIQ,
    };
    const api = fakeApi({ 'GET /quotations/waiting': pageOf([waiting]) });
    const user = open('/?month=2026-03', farida);
    await screen.findByRole('heading', { name: 'Sold in Mar 2026' });
    expect((await screen.findByTestId('waiting-row')).textContent).toMatch(/৳\s1,80,000/);
    await user.click(screen.getByTestId('month-previous'));
    await screen.findByRole('heading', { name: 'Sold in Feb 2026' });
    await waitFor(() => expect(lastQuery(api, 'GET /numbers')).toEqual({ month: '2026-02' }));
    await user.click(screen.getByTestId('month-next'));
    await screen.findByRole('heading', { name: 'Sold in Mar 2026' });
  });
});

describe('a deal form', () => {
  test('sends the amount as a number, however it is typed', async () => {
    const api = fakeApi({ 'POST /deals': answer(HASAN) });
    const user = open('/deals/new');
    await user.type(await screen.findByLabelText("Customer's name"), 'Mr Hasan');
    await user.type(screen.getByLabelText('Expected amount'), '৮০,০০০{Enter}');
    await screen.findByText('The deal is saved.');
    expect(window.location.pathname).toBe(AT);
    const body = { customer: 'Mr Hasan', phone: '', note: '', expectedAmount: 80_000 };
    expect(api.to('POST /deals')[0]!.body).toEqual(body);
  });

  test('shows what is wrong beside its field', async () => {
    fakeApi({ 'POST /deals': wrong('phone', 'NOT_A_PHONE') });
    const user = open('/deals/new');
    const phone = await screen.findByLabelText('Phone');
    await user.click(screen.getByTestId('deal-form-submit'));
    await screen.findByText(/Enter a Bangladesh phone number/);
    expect(document.activeElement).toBe(phone);
    expect(phone.getAttribute('aria-describedby')).toBe(
      'deal-form-phone-hint deal-form-phone-error',
    );
  });

  test('can load the latest after someone else changed the deal', async () => {
    const api = fakeApi({ [`PATCH ${AT}`]: refuse(409, 'DEAL_CHANGED') });
    const user = open(`${AT}/edit`);
    const note = await screen.findByLabelText<HTMLTextAreaElement>('What do they want?');
    await user.type(note, ' more');
    await user.click(screen.getByTestId('deal-form-submit'));
    api.replies[`GET ${AT}`] = answer({ ...HASAN, note: 'Two sofas', version: 4 });
    await user.click(await screen.findByTestId('deal-form-load-latest'));
    await waitFor(() => expect(note.value).toBe('Two sofas'));
    api.replies[`PATCH ${AT}`] = answer(HASAN);
    await user.click(screen.getByTestId('deal-form-submit'));
    await screen.findByText('The deal is saved.');
    expect(api.to(`PATCH ${AT}`).at(-1)!.body).toMatchObject({ note: 'Two sofas', version: 4 });
  });
});

describe('a deal', () => {
  test('that does not exist leads back to the first page', async () => {
    fakeApi({ [`GET ${AT}`]: refuse(404, 'NOT_FOUND') });
    open(AT);
    expect((await screen.findByRole('alert')).textContent).toContain('This was not found.');
  });

  test('shows its history with what an edit changed', async () => {
    const changes = [
      { field: 'note', from: 'A sofa set', to: 'Two sofas' },
      { field: 'expectedAmount', from: '80000', to: '120000' },
    ];
    const edited = { ...SAVED, kind: 'DEAL_EDITED', amount: null, changes };
    fakeApi({ [`GET ${AT}/history`]: pageOf([edited]) });
    open(AT);
    await screen.findByText('What do they want?: A sofa set → Two sofas');
    await screen.findByText(/Expected amount: ৳\s80,000 → ৳\s1,20,000/);
  });
});

describe('the price list', () => {
  test('has no buttons for a salesperson, who sees only what can be chosen', async () => {
    const api = fakeApi();
    open('/products');
    const rows = await screen.findAllByTestId('product-row');
    expect(rows.flatMap((row) => within(row).queryAllByRole('button'))).toEqual([]);
    expect(lastQuery(api, 'GET /products')).toEqual({ page: '1', onlyListed: 'true' });
  });

  test('takes a product off, and explains a refusal', async () => {
    const route = `PATCH /products/${SOFA.id}`;
    const api = fakeApi({ [route]: refuse(409, 'PRODUCT_CHANGED') });
    const user = open('/products', farida);
    await user.click(await screen.findByRole('button', { name: 'Take off the list: Sofa' }));
    await screen.findByText(/This product has changed/);
    const off = { ...SOFA, listed: false, version: 2 };
    api.replies[route] = () => {
      api.replies['GET /products'] = pageOf([off]);
      return answer(off);
    };
    await user.click(screen.getByRole('button', { name: 'Take off the list: Sofa' }));
    await screen.findByText('The product is off the list.');
    await screen.findByRole('button', { name: 'Put back on the list: Sofa' });
    expect(api.to(route).at(-1)!.body).toEqual({ listed: false, version: 1 });
  });

  test('gets a new product, unless the name is used', async () => {
    const api = fakeApi({ 'POST /products': refuse(409, 'NAME_USED') });
    const user = open('/products', farida);
    await user.click(await screen.findByTestId('products-add'));
    await user.type(screen.getByLabelText('Name'), 'Stool');
    await user.click(screen.getByTestId('product-form-submit'));
    await screen.findByText('Another product has this name.');
    // Nothing typed is sent as nothing, so that the API can say what is missing.
    expect(api.to('POST /products')[0]!.body).toEqual({ name: 'Stool', price: null });
    api.replies['POST /products'] = answer(SOFA);
    await user.type(screen.getByLabelText('Price'), '2,500{Enter}');
    await screen.findByText('The product is saved.');
    expect(api.to('POST /products').at(-1)!.body).toEqual({ name: 'Stool', price: 2500 });
  });

  test('shows the earlier prices of a product', async () => {
    const change = { id: 1, actor: farida.user, happenedAt: SAVED.happenedAt, name: 'Sofa' };
    fakeApi({
      [`GET /products/${SOFA.id}/history`]: pageOf([
        { ...change, id: 2, price: 60_000, listed: true },
        { ...change, price: 58_000, listed: false },
      ]),
    });
    const user = open('/products', farida);
    await user.click(await screen.findByRole('button', { name: 'Earlier prices: Sofa' }));
    expect((await screen.findByTestId('price-history')).textContent).toMatch(/58,000 Sofa Off the/);
    await user.click(screen.getByTestId('dialog-close'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
