import { screen, waitFor } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import type { Quotation } from '../src/api/types.js';
import {
  answer,
  AT,
  CUSHION,
  DRAFT,
  fakeApi,
  farida,
  HASAN,
  open,
  refuse,
  SENT,
  SOFA,
  withQuotations,
  wrong,
} from './fake-api.js';

const DEAL = `GET ${AT}`;
const FORM = `${AT}/quotation`;
const stepOf = (step: string) => `POST /quotations/${DRAFT.id}/${step}`;
const LINES = `PUT /quotations/${DRAFT.id}/lines`;
/** Changes the deal at the moment a step arrives, as the API does. */
const become =
  (api: ReturnType<typeof fakeApi>, ...quotations: Quotation[]) =>
  () => {
    api.replies[DEAL] = withQuotations(...quotations);
    return answer(HASAN);
  };
const total = () => screen.getByTestId('quotation-total').textContent;

describe('a version', () => {
  test('is put to the director, taken back and sent, with the content that was seen', async () => {
    const waiting = { ...DRAFT, status: 'WAITING', askedAt: DRAFT.createdAt } as const;
    const large = { ...DRAFT, needsApproval: true };
    const api = fakeApi({
      [DEAL]: withQuotations(large),
    });
    api.replies[stepOf('ask')] = become(api, { ...waiting, needsApproval: true });
    api.replies[stepOf('take-back')] = become(api, DRAFT);
    api.replies[stepOf('send')] = become(api, SENT);
    const user = open(AT);
    const ask = await screen.findByTestId('version-ask');
    expect(screen.queryByTestId('version-send')).toBeNull();
    await user.click(ask);
    await screen.findByText('The director is asked for approval.');
    await user.click(await screen.findByTestId('version-take-back'));
    await user.click(await screen.findByTestId('version-send'));
    await screen.findByText('Can be accepted until Wed 16 Dec', { exact: false });
    expect(api.to(stepOf('ask'))[0]!.body).toEqual({ version: 4 });
    expect(api.to(stepOf('take-back'))[0]!.body).toBeUndefined();
    expect(api.to(stepOf('send'))[0]!.body).toEqual({ version: 4 });
  });

  test('says why a step was refused, and shows the deal as it is now', async () => {
    const api = fakeApi({
      [DEAL]: withQuotations(DRAFT),
      [stepOf('send')]: refuse(409, 'QUOTATION_CHANGED'),
    });
    const user = open(AT);
    const send = await screen.findByTestId('version-send');
    api.replies[DEAL] = withQuotations({ ...DRAFT, total: 66_000, version: 5 });
    await user.click(send);
    await screen.findByText(/has changed since you opened it/);
    expect((await screen.findAllByText(/66,000/)).length).toBeGreaterThan(0);
  });

  test('is accepted or refused only after a question', async () => {
    const api = fakeApi({
      [DEAL]: withQuotations(SENT),
      [stepOf('reject')]: refuse(409, 'QUOTATION_EXPIRED'),
    });
    const user = open(AT);
    await user.click(await screen.findByTestId('version-accept'));
    await user.click(screen.getByTestId('dialog-cancel'));
    await user.click(screen.getByTestId('version-reject'));
    await screen.findByText(/Did Mr Hasan refuse version 1 for ৳\s63,000\?/);
    expect(api.to(stepOf('reject'))).toHaveLength(0);
    await user.click(screen.getByTestId('reject-submit'));
    await screen.findByText('This quotation has expired. Make a new version.');
    expect(api.to(stepOf('accept'))).toHaveLength(0);
  });

  test('is sent back by the director with a comment that the salesperson sees', async () => {
    const waiting = { ...DRAFT, status: 'WAITING', askedAt: DRAFT.createdAt } as const;
    const api = fakeApi({
      [DEAL]: withQuotations(waiting),
      [stepOf('send-back')]: wrong('comment', 'REQUIRED'),
    });
    const user = open(AT, farida);
    await user.click(await screen.findByTestId('version-send-back'));
    await user.click(screen.getByTestId('send-back-submit'));
    await screen.findByText('Fill this in.');
    api.replies[stepOf('send-back')] = become(api, { ...DRAFT, directorComment: 'Too low' });
    await user.type(screen.getByLabelText('What should be changed?'), 'Too low');
    await user.click(screen.getByTestId('send-back-submit'));
    await screen.findByText('Too low');
    expect(api.to(stepOf('send-back')).at(-1)!.body).toEqual({ version: 4, comment: 'Too low' });
  });

  test('that is new opens its form with what is different', async () => {
    const made = {
      deal: HASAN,
      leftOut: ['Lamp'],
      earlierPrices: [
        { productId: SOFA.id, price: 58_000 },
        { productId: CUSHION.id, price: 1_500 },
      ],
    };
    const api = fakeApi({
      [DEAL]: withQuotations(SENT),
      [`POST ${AT}/quotations`]: refuse(409, 'NOTHING_LEFT'),
    });
    const user = open(AT);
    await user.click(await screen.findByTestId('deal-new-version'));
    await screen.findByText(/None of these products/);
    const change = become(api, { ...DRAFT, id: 'new', number: 2 }, SENT);
    api.replies[`POST ${AT}/quotations`] = () => {
      change();
      return answer(made);
    };
    await user.click(screen.getByTestId('deal-new-version'));
    await screen.findByText(/off the price list: Lamp/);
    expect(screen.getAllByText(/in the earlier version/)).toHaveLength(1);
    expect(api.to(`POST ${AT}/quotations`)[0]!.body).toEqual({ fromQuotationId: SENT.id });
  });
});

describe('a quotation form', () => {
  test('adds up while the person types, and sends the products', async () => {
    const api = fakeApi({ [`POST ${AT}/quotations`]: wrong('lines.1.quantity', 'NOT_A_QUANTITY') });
    const user = open(FORM);
    await user.click(await screen.findByRole('button', { name: 'Add: Sofa' }));
    await user.click(screen.getByRole('button', { name: 'Add: Cushion' }));
    const cushions = screen.getByLabelText('Quantity: Cushion');
    expect(document.activeElement).toBe(cushions);
    await user.clear(cushions);
    await user.type(cushions, 'two');
    expect(total()).toMatch(/৳\s60,000/);
    await user.click(screen.getByTestId('quotation-form-submit'));
    await screen.findByText('Enter a whole number from 1 to 9,999.');
    expect(document.activeElement).toBe(cushions);
    await user.clear(cushions);
    await user.type(cushions, '৩০');
    expect(total()).toMatch(/৳\s1,05,000/);
    expect(screen.getByTestId('quotation-above-limit')).toBeTruthy();
    api.replies[`POST ${AT}/quotations`] = answer({ deal: HASAN, leftOut: [], earlierPrices: [] });
    await user.click(screen.getByTestId('quotation-form-submit'));
    await screen.findByText('The quotation is saved.');
    expect(api.to(`POST ${AT}/quotations`).at(-1)!.body).toEqual({
      lines: [
        { productId: SOFA.id, quantity: 1 },
        { productId: CUSHION.id, quantity: 30 },
      ],
    });
  });

  test('keeps the price a product has in the draft', async () => {
    const api = fakeApi({ [DEAL]: withQuotations(DRAFT), [LINES]: answer(HASAN) });
    api.replies['GET /products'] = answer({
      items: [{ ...SOFA, price: 65_000 }],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const user = open(FORM);
    await user.click(await screen.findByRole('button', { name: 'Remove: Sofa' }));
    expect(total()).toMatch(/৳\s3,000/);
    await user.click(await screen.findByRole('button', { name: 'Add: Sofa' }));
    expect(total()).toMatch(/৳\s63,000/);
    await user.click(screen.getByTestId('quotation-form-submit'));
    await screen.findByText('The quotation is saved.');
    expect(api.to(LINES)[0]!.body).toEqual({
      version: 4,
      lines: [
        { productId: CUSHION.id, quantity: 2 },
        { productId: SOFA.id, quantity: 1 },
      ],
    });
  });

  test('says that products are needed', async () => {
    fakeApi({ [`POST ${AT}/quotations`]: wrong('lines', 'REQUIRED') });
    const user = open(FORM);
    await user.click(await screen.findByTestId('quotation-form-submit'));
    expect((await screen.findByRole('alert')).textContent).toBe('Fill this in.');
  });

  test('can load the latest after the draft changed elsewhere', async () => {
    const api = fakeApi({
      [DEAL]: withQuotations(DRAFT),
      [LINES]: refuse(409, 'QUOTATION_CHANGED'),
    });
    const user = open(FORM);
    await user.click(await screen.findByTestId('quotation-form-submit'));
    const lines = [{ ...DRAFT.lines[0]!, quantity: 3 }];
    api.replies[DEAL] = withQuotations({ ...DRAFT, lines, version: 5 });
    await user.click(await screen.findByTestId('quotation-form-load-latest'));
    await waitFor(() => expect(total()).toMatch(/৳\s1,80,000/));
    api.replies[LINES] = answer(HASAN);
    await user.click(screen.getByTestId('quotation-form-submit'));
    await screen.findByText('The quotation is saved.');
    expect(api.to(LINES).at(-1)!.body).toMatchObject({ version: 5 });
  });

  test('is closed while the director looks at the quotation', async () => {
    fakeApi({ [DEAL]: withQuotations({ ...DRAFT, status: 'WAITING' }) });
    open(FORM);
    await screen.findByRole('heading', { name: /Version 1/ });
    expect(window.location.pathname).toBe(AT);
  });
});
