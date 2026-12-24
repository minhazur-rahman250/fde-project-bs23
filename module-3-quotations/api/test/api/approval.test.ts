import { describe, expect, test } from '@jest/globals';
import type { WaitingPageView } from '../../src/quotations/quotation.view.js';
import { statuses, wrongFields } from './test-api.js';
import { useApi } from './use-api.js';

const api = useApi();

/** A deal of Rafiq's whose dining set waits for the director. */
async function waiting() {
  const { id: dealId } = await api().deal();
  const quotation = await api().did(
    'rafiq',
    await api().draft('rafiq', dealId, [['dining']]),
    'ask',
  );
  return { dealId, quotation };
}

describe('asking', () => {
  test('refuses to send a large quotation without approval', async () => {
    const { id } = await api().deal();
    const draft = await api().draft('rafiq', id, [['dining']]);
    expect(draft.needsApproval).toBe(true);
    const { status, body } = await api().step('rafiq', draft, 'send');
    expect(status).toBe(409);
    expect(body).toMatchObject({ code: 'APPROVAL_NEEDED' });
    expect(await api().open(id)).toMatchObject({ stage: 'NEW', quotations: [{ status: 'DRAFT' }] });
  });

  test('needs approval only above one lakh', async () => {
    const answers = [];
    for (const price of [1_00_000, 1_00_001]) {
      const product = await api().product(`Bed of ${price}`, price);
      const { id } = await api().deal();
      const draft = await api().draft('rafiq', id, [[product]]);
      expect(draft).toMatchObject({ total: price, needsApproval: price > 1_00_000 });
      answers.push(await api().step('rafiq', draft, 'send'));
    }
    expect(statuses(answers)).toEqual([200, 409]);
  });

  test('locks a quotation while it waits for approval', async () => {
    const { dealId, quotation } = await waiting();
    expect(quotation).toMatchObject({ status: 'WAITING', askedAt: '2026-12-01T04:00:00.000Z' });
    const answers = [
      await api().change('rafiq', quotation, [['cushion']]),
      await api().step('rafiq', quotation, 'send'),
      await api().step('rafiq', quotation, 'ask'),
    ];
    expect(statuses(answers)).toEqual([409, 409, 409]);
    expect((await api().open(dealId)).quotations[0]).toEqual(quotation);
  });

  test('lets the salesperson take a waiting quotation back', async () => {
    const { quotation } = await waiting();
    const draft = await api().did('rafiq', quotation, 'take-back');
    expect(draft).toMatchObject({ status: 'DRAFT', askedAt: null });
    const { status, body } = await api().change('rafiq', draft, [['cushion']]);
    expect(status).toBe(200);
    expect(body.quotations[0]!.total).toBe(1_500);
    expect((await api().step('rafiq', draft, 'take-back')).body).toMatchObject({
      code: 'NOT_WAITING',
    });
  });

  test('refuses an approval request that is not needed', async () => {
    const { id } = await api().deal();
    const { status, body } = await api().step('rafiq', await api().draft('rafiq', id), 'ask');
    expect(status).toBe(409);
    expect(body).toMatchObject({ code: 'APPROVAL_NOT_NEEDED' });
    // An approval that is there already is not asked for again.
    const approved = await api().did('farida', (await waiting()).quotation, 'approve');
    expect((await api().step('rafiq', approved, 'ask')).status).toBe(409);
  });
});

describe('deciding', () => {
  test('lets an approved quotation be sent', async () => {
    const { dealId, quotation } = await waiting();
    const approved = await api().did('farida', quotation, 'approve');
    expect(approved).toMatchObject({
      status: 'DRAFT',
      needsApproval: false,
      approvedBy: { name: 'Farida' },
      approvedAt: '2026-12-01T04:00:00.000Z',
    });
    expect((await api().did('rafiq', approved, 'send')).status).toBe('SENT');
    const told = (await api().history(dealId)).find(({ kind }) => kind === 'APPROVED');
    expect(told).toMatchObject({ actor: { name: 'Farida' }, amount: 1_20_000 });
  });

  test('sends a quotation back with a comment', async () => {
    const { dealId, quotation } = await waiting();
    const comment = 'too low for this customer';
    const back = await api().did('farida', quotation, 'send-back', comment);
    expect(back).toMatchObject({ status: 'DRAFT', directorComment: comment, needsApproval: true });
    expect((await api().step('rafiq', back, 'send')).status).toBe(409);
    expect((await api().history(dealId)).at(-1)).toMatchObject({
      kind: 'SENT_BACK',
      words: comment,
      actor: { name: 'Farida' },
    });
    expect((await api().did('rafiq', back, 'ask')).directorComment).toBeNull();
  });

  test('refuses to send back without a comment', async () => {
    const { dealId, quotation } = await waiting();
    const answer = await api().step('farida', quotation, 'send-back', '  ');
    expect(answer.status).toBe(422);
    expect(wrongFields(answer as never)).toEqual({ comment: 'REQUIRED' });
    expect(await api().statusesOf(dealId)).toEqual(['WAITING']);
  });

  test('removes the approval when an approved draft changes', async () => {
    const approved = await api().did('farida', (await waiting()).quotation, 'approve');
    const same = await api().change('rafiq', approved, [['dining']]);
    expect(same.body.quotations[0]!.approvedBy).toMatchObject({ name: 'Farida' });
    const changed = (await api().change('rafiq', approved, [['dining', 2]])).body.quotations[0]!;
    expect(changed).toMatchObject({ approvedBy: null, approvedAt: null, needsApproval: true });
    const { status, body } = await api().step('rafiq', changed, 'send');
    expect(status).toBe(409);
    expect(body).toMatchObject({ code: 'APPROVAL_NEEDED' });
  });

  test('refuses to approve a quotation that has changed', async () => {
    const { dealId, quotation: seen } = await waiting();
    const draft = await api().did('rafiq', seen, 'take-back');
    const changed = (await api().change('rafiq', draft, [['dining', 2]])).body.quotations[0]!;
    await api().did('rafiq', changed, 'ask');
    for (const step of ['approve', 'send-back'] as const) {
      const { status, body } = await api().step('farida', seen, step, 'No');
      expect(status).toBe(409);
      expect(body).toMatchObject({ code: 'QUOTATION_CHANGED' });
    }
    expect((await api().open(dealId)).quotations[0]).toMatchObject({
      status: 'WAITING',
      approvedBy: null,
    });
  });

  test('lists the waiting quotations, oldest first', async () => {
    const asked = [];
    for (const [index, who] of (['rafiq', 'mitu', 'rafiq'] as const).entries()) {
      api().clock.set(`2026-12-01 1${index}:00`);
      const { id } = await api().deal(who, { customer: `Customer ${index}` });
      const draft = await api().draft(who, id, [['dining', index + 1]]);
      asked.push(await api().did(who, draft, 'ask'));
    }
    await api().draft('mitu', (await api().deal('mitu')).id, [['dining']]);
    const list = async (query = '') =>
      (await api().as('farida').get<WaitingPageView>(`/quotations/waiting${query}`)).body;
    const { items, total } = await list();
    expect(total).toBe(3);
    expect(items.map(({ id }) => id)).toEqual(asked.map(({ id }) => id));
    expect(items[1]).toMatchObject({
      deal: { customer: 'Customer 1' },
      salesperson: { name: 'Mitu' },
      number: 1,
      total: 2_40_000,
      askedAt: '2026-12-01T05:00:00.000Z',
    });
    expect((await list('?page=2&pageSize=2')).items).toEqual(items.slice(2));
  });
});
