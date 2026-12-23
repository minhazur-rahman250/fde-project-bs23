import { afterAll, beforeAll, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { HistoryRepository } from '../../src/database/history.repository.js';
import type { LeadView } from '../../src/leads/lead.view.js';
import { HASAN, RINA, TestApi, wrongFields, type Who } from './test-api.js';

let api: TestApi;
beforeAll(async () => {
  api = await TestApi.start();
});
beforeEach(() => api.reset());
afterAll(() => api.stop());

const edit = (who: Who, lead: LeadView, changes: object) =>
  api.as(who).patch(`/leads/${lead.id}`, { version: lead.version, ...changes });

const refusal = async (work: Promise<{ status: number; body: { code: string } }>) => {
  const { status, body } = await work;
  return [status, body.code];
};
const CLOSED = [409, 'LEAD_CLOSED'];
const NOT_ALLOWED = [409, 'STEP_NOT_ALLOWED'];
const INVALID = [422, 'INVALID_FIELDS'];
const NOT_FOUND = [404, 'LEAD_NOT_FOUND'];

/** Rina's lead, moved along the given steps by Karim. */
async function rinaAt(...steps: string[]): Promise<LeadView> {
  let lead = await api.lead('karim');
  for (const step of steps) {
    const reason = step === 'LOST' ? { lostReason: 'NO_ANSWER' } : {};
    lead = (await api.move('karim', lead.id, step, reason)).body;
    expect(lead.step).toBe(step);
  }
  return lead;
}

describe('editing', () => {
  test('edits an open lead', async () => {
    const lead = await rinaAt();
    const changes = { amount: 60000, note: 'wedding and holud' };
    expect((await edit('karim', lead, changes)).status).toBe(200);
    expect(await api.open(lead.id)).toMatchObject({ ...RINA, ...changes, version: 2 });
  });

  test('clears a note, and names the wrong fields of an edit', async () => {
    const lead = await rinaAt();
    expect((await edit('karim', lead, { note: '' })).status).toBe(200);
    expect((await api.open(lead.id)).note).toBeNull();
    const wrong = await edit('karim', lead, { version: undefined, name: null, amount: 0 });
    expect(wrong.status).toBe(422);
    expect(wrongFields(wrong)).toEqual(['name', 'amount', 'version']);
  });

  test("refuses edits and moves on another salesperson's lead", async () => {
    const lead = await rinaAt();
    expect(await refusal(edit('sumi', lead, { amount: 1 }))).toEqual(NOT_FOUND);
    expect(await refusal(api.move('sumi', lead.id, 'PROPOSAL_SENT'))).toEqual(NOT_FOUND);
    // Wrong fields must not show that the lead exists.
    expect(await refusal(edit('sumi', lead, { amount: 'x' }))).toEqual(NOT_FOUND);
    expect(await api.open(lead.id)).toEqual(lead);
  });

  test('refuses an edit to a phone that is already saved', async () => {
    await rinaAt();
    const hasan = await api.lead('karim', HASAN);
    const answer = await edit('karim', hasan, { phone: '+8801711000000' });
    expect(answer.status).toBe(409);
    expect(answer.body.code).toBe('PHONE_SAVED');
    expect((await api.open(hasan.id)).phone).toBe(HASAN.phone);
  });

  test("accepts a lead's own phone typed another way", async () => {
    const lead = await rinaAt();
    expect((await edit('karim', lead, { phone: '01711-000000' })).status).toBe(200);
    expect(await api.open(lead.id)).toEqual(lead);
  });

  test('never changes a step through an edit', async () => {
    const lead = await rinaAt();
    expect((await edit('karim', lead, { step: 'WON', amount: 60000 })).status).toBe(200);
    expect(await api.open(lead.id)).toMatchObject({ step: 'NEW', amount: 60000 });
  });

  test('refuses an edit to a lead that has changed since it was opened', async () => {
    const lead = await rinaAt();
    expect((await edit('farhana', lead, { amount: 45000 })).status).toBe(200);
    const answer = await edit('karim', lead, { note: 'late change' });
    expect(answer.status).toBe(409);
    expect(answer.body.message).toBe(
      'This lead has changed since you opened it. Reload it and try again.',
    );
    expect(await api.open(lead.id)).toMatchObject({ amount: 45000, note: RINA.note });
  });

  test('refuses editing a closed lead', async () => {
    const lead = await rinaAt('PROPOSAL_SENT', 'WON');
    expect(await refusal(edit('karim', lead, { amount: 60000 }))).toEqual(CLOSED);
    expect((await api.open(lead.id)).amount).toBe(RINA.amount);
  });

  test('lets the owner edit any open lead', async () => {
    const lead = await rinaAt();
    expect((await edit('farhana', lead, { amount: 45000 })).status).toBe(200);
    expect(await api.open(lead.id)).toMatchObject({
      amount: 45000,
      salesperson: { name: 'Karim' },
    });
  });

  test('locks closed leads for the owner too', async () => {
    const lead = await rinaAt('LOST');
    expect(await refusal(edit('farhana', lead, { amount: 60000 }))).toEqual(CLOSED);
    expect(await refusal(api.move('farhana', lead.id, 'NEW'))).toEqual(CLOSED);
    expect(await api.open(lead.id)).toEqual(lead);
  });
});

describe('moving', () => {
  test('moves a lead from New to Proposal sent', async () => {
    const lead = await rinaAt('PROPOSAL_SENT');
    expect((await api.open(lead.id)).step).toBe('PROPOSAL_SENT');
  });

  test('moves a lead from Proposal sent to Won', async () => {
    const lead = await rinaAt('PROPOSAL_SENT', 'WON');
    expect(await api.open(lead.id)).toMatchObject({ step: 'WON', allowedSteps: [] });
  });

  test('refuses moving a lead from New to Won', async () => {
    const lead = await rinaAt();
    expect(await refusal(api.move('karim', lead.id, 'WON'))).toEqual(NOT_ALLOWED);
    expect((await api.open(lead.id)).step).toBe('NEW');
  });

  test('refuses moving a lead back', async () => {
    const lead = await rinaAt('PROPOSAL_SENT');
    expect(await refusal(api.move('karim', lead.id, 'NEW'))).toEqual(NOT_ALLOWED);
    expect((await api.open(lead.id)).step).toBe('PROPOSAL_SENT');
  });

  test('refuses an unknown step', async () => {
    const lead = await rinaAt();
    const answer = await api.move('karim', lead.id, 'SOLD', { lostReason: 'NO_ANSWER' });
    expect(answer.status).toBe(422);
    expect(await refusal(api.move('karim', lead.id, 'SOLD'))).toEqual(INVALID);
  });

  test('moves a lead whose details changed since it was opened', async () => {
    const lead = await rinaAt('PROPOSAL_SENT');
    await edit('farhana', lead, { amount: 45000 });
    expect((await api.move('karim', lead.id, 'WON')).status).toBe(200);
    expect(await api.open(lead.id)).toMatchObject({ step: 'WON', amount: 45000 });
  });

  test('refuses a phone whose lead is closed', async () => {
    await rinaAt('LOST');
    const answer = await api.as('karim').post('/leads', RINA);
    expect(answer.status).toBe(409);
    expect(await api.leadsWithPhone(RINA.phone)).toBe(1);
  });

  test('refuses moving a Won lead', async () => {
    const lead = await rinaAt('PROPOSAL_SENT', 'WON');
    const lost = api.move('karim', lead.id, 'LOST', { lostReason: 'NO_ANSWER' });
    expect(await refusal(lost as never)).toEqual(CLOSED);
    expect((await api.open(lead.id)).step).toBe('WON');
  });

  test('refuses moving a Lost lead', async () => {
    const lead = await rinaAt('LOST');
    expect(await refusal(api.move('karim', lead.id, 'PROPOSAL_SENT'))).toEqual(CLOSED);
    expect((await api.open(lead.id)).step).toBe('LOST');
  });
});

describe('losing a lead', () => {
  const lose = (lead: LeadView, other: object) =>
    api.as('karim').post(`/leads/${lead.id}/step`, { step: 'LOST', ...other });

  test('closes a lead as Lost with a reason', async () => {
    const lead = await rinaAt('PROPOSAL_SENT');
    expect((await lose(lead, { lostReason: 'TOO_EXPENSIVE' })).status).toBe(200);
    expect(await api.open(lead.id)).toMatchObject({ step: 'LOST', lostReason: 'TOO_EXPENSIVE' });
  });

  test('moves a lead from New to Lost', async () => {
    const lead = await rinaAt();
    expect((await lose(lead, { lostReason: 'NO_ANSWER' })).status).toBe(200);
    expect((await api.open(lead.id)).step).toBe('LOST');
  });

  test('refuses Lost without a reason', async () => {
    const lead = await rinaAt();
    for (const other of [{}, { lostReason: null }, { lostReason: 'BORED' }]) {
      const answer = await lose(lead, other);
      expect(answer.status).toBe(422);
      expect(answer.body.fields).toEqual([
        { field: 'lostReason', message: 'Choose why the lead was lost.' },
      ]);
    }
    expect((await api.open(lead.id)).step).toBe('NEW');
  });

  test('refuses the reason Other without text', async () => {
    const lead = await rinaAt();
    for (const lostReasonText of [undefined, '   ']) {
      const answer = await lose(lead, { lostReason: 'OTHER', lostReasonText });
      expect(answer.status).toBe(422);
      expect(wrongFields(answer)).toEqual(['lostReasonText']);
    }
    expect((await api.open(lead.id)).step).toBe('NEW');
  });

  test('keeps the text of the reason Other', async () => {
    const lead = await rinaAt();
    const other = { lostReason: 'OTHER', lostReasonText: 'Moved abroad' };
    expect((await lose(lead, other)).status).toBe(200);
    expect(await api.open(lead.id)).toMatchObject(other);
    expect((await api.history(lead.id))[0]).toMatchObject(other);
  });

  test('refuses a Lost reason on any other step', async () => {
    const lead = await rinaAt('PROPOSAL_SENT');
    const answer = await api
      .as('karim')
      .post(`/leads/${lead.id}/step`, { step: 'WON', lostReason: 'NO_ANSWER' });
    expect(answer.status).toBe(422);
    expect(wrongFields(answer)).toEqual(['lostReason']);
    expect(await api.open(lead.id)).toEqual(lead);
  });
});

describe('history', () => {
  test('records who moved a lead, when and between which steps', async () => {
    api.clock.set('2026-12-03 11:20');
    const lead = await rinaAt('PROPOSAL_SENT');
    expect(await api.history(lead.id, 'karim')).toEqual([
      expect.objectContaining({
        kind: 'STEP',
        actor: { id: api.ids.karim, name: 'Karim' },
        fromStep: 'NEW',
        toStep: 'PROPOSAL_SENT',
        happenedAt: '2026-12-03T05:20:00.000Z',
        fromSalesperson: null,
        toSalesperson: null,
      }),
    ]);
  });

  test('lists history oldest first with the lost reason', async () => {
    const lead = await rinaAt('PROPOSAL_SENT');
    api.clock.set('2026-12-09 10:30');
    await api.move('karim', lead.id, 'LOST', { lostReason: 'TOO_EXPENSIVE' });
    const entries = await api.history(lead.id);
    expect(entries.map((entry) => [entry.toStep, entry.lostReason])).toEqual([
      ['PROPOSAL_SENT', null],
      ['LOST', 'TOO_EXPENSIVE'],
    ]);
  });

  test('keeps the step when its history cannot be saved', async () => {
    const lead = await rinaAt();
    const failing = jest
      .spyOn(api.app.get(HistoryRepository), 'insert')
      .mockRejectedValue(new Error(`no room for ${RINA.phone}`));
    const answer = await api.as('karim').post(`/leads/${lead.id}/step`, { step: 'PROPOSAL_SENT' });
    failing.mockRestore();
    expect(answer.status).toBe(500);
    expect(answer.body).toEqual({
      statusCode: 500,
      code: 'UNEXPECTED',
      message: 'Something went wrong. Try again.',
    });
    expect(await api.open(lead.id)).toEqual(lead);
    const log = api.logs.join('');
    expect(log).toContain('"context":"Errors"');
    expect(log).not.toContain(RINA.phone);
  });

  test('offers no way to change history', async () => {
    const lead = await rinaAt('PROPOSAL_SENT');
    const before = await api.history(lead.id);
    const paths = [`/leads/${lead.id}/history`, `/leads/${lead.id}/history/${before[0]!.id}`];
    for (const path of paths) {
      for (const method of ['post', 'put', 'patch', 'delete'] as const) {
        const answer = await api.call(api.token('farhana'), method, path, { toStep: 'WON' });
        expect(answer.status).toBe(404);
      }
    }
    expect(await api.history(lead.id)).toEqual(before);
  });

  test("records the owner's own moves under her name", async () => {
    const lead = await rinaAt();
    await api.move('farhana', lead.id, 'PROPOSAL_SENT');
    expect((await api.history(lead.id))[0]!.actor.name).toBe('Farhana');
    expect((await api.open(lead.id)).salesperson.name).toBe('Karim');
  });
});

describe('Waiting', () => {
  /** A lead that came in on 2 Dec and is Waiting on 9 Dec. */
  const waitingLead = async () => {
    api.clock.set('2026-12-02 10:00');
    const { id } = await rinaAt();
    api.clock.set('2026-12-09 10:00');
    const lead = await api.open(id);
    expect(lead.waiting).toBe(true);
    return lead;
  };

  test('ends Waiting when the step changes', async () => {
    const lead = await waitingLead();
    expect((await api.move('karim', lead.id, 'PROPOSAL_SENT')).body.waiting).toBe(false);
  });

  test('ends Waiting when a detail changes', async () => {
    const lead = await waitingLead();
    await edit('karim', lead, { note: 'Called her' });
    expect((await api.open(lead.id)).waiting).toBe(false);
  });

  test('keeps Waiting when nothing is changed', async () => {
    const lead = await waitingLead();
    expect((await edit('karim', lead, RINA)).status).toBe(200);
    expect(await api.open(lead.id)).toEqual(lead);
  });

  test('keeps Waiting after a hand-over', async () => {
    const lead = await waitingLead();
    expect((await api.handOver('farhana', lead.id, 'sumi')).body.waiting).toBe(true);
  });
});

describe('handing over', () => {
  test('refuses a hand-over by a salesperson', async () => {
    const lead = await rinaAt();
    expect(await refusal(api.handOver('karim', lead.id, 'sumi') as never)).toEqual([
      403,
      'OWNER_ONLY',
    ]);
    expect((await api.open(lead.id)).salesperson.name).toBe('Karim');
  });

  test('moves a lead to another salesperson', async () => {
    const lead = await rinaAt('PROPOSAL_SENT');
    expect((await api.handOver('farhana', lead.id, 'sumi')).status).toBe(200);
    expect((await api.as('karim').get(`/leads/${lead.id}`)).status).toBe(404);
    expect((await api.open(lead.id, 'sumi')).name).toBe('Rina');
    expect(await api.history(lead.id, 'sumi')).toHaveLength(2);
  });

  test('records a hand-over in the history', async () => {
    const lead = await rinaAt();
    api.clock.set('2026-12-09 15:05');
    await api.handOver('farhana', lead.id, 'sumi');
    expect(await api.history(lead.id)).toEqual([
      expect.objectContaining({
        kind: 'HAND_OVER',
        actor: { id: api.ids.farhana, name: 'Farhana' },
        fromSalesperson: { id: api.ids.karim, name: 'Karim' },
        toSalesperson: { id: api.ids.sumi, name: 'Sumi' },
        happenedAt: '2026-12-09T09:05:00.000Z',
        fromStep: null,
        toStep: null,
      }),
    ]);
  });

  test('refuses handing over a closed lead', async () => {
    const lead = await rinaAt('LOST');
    expect(await refusal(api.handOver('farhana', lead.id, 'sumi') as never)).toEqual(CLOSED);
    expect((await api.open(lead.id)).salesperson.name).toBe('Karim');
  });

  test('refuses a hand-over to the same salesperson', async () => {
    const lead = await rinaAt();
    const answer = await api
      .as('farhana')
      .post(`/leads/${lead.id}/hand-over`, { salespersonId: api.ids.karim });
    expect(answer.status).toBe(422);
    expect(answer.body.fields).toEqual([
      { field: 'salespersonId', message: 'This lead is already with that salesperson.' },
    ]);
    expect(await api.history(lead.id)).toEqual([]);
  });

  test('refuses a hand-over to nobody or to the owner', async () => {
    const lead = await rinaAt();
    for (const salespersonId of [undefined, api.ids.farhana]) {
      const answer = await api.as('farhana').post(`/leads/${lead.id}/hand-over`, { salespersonId });
      expect(wrongFields(answer)).toEqual(['salespersonId']);
    }
  });
});
