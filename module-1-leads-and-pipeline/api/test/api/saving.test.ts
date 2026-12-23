import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import type { LeadView } from '../../src/leads/lead.view.js';
import { HASAN, RINA, TestApi, wrongFields, type Who } from './test-api.js';

let api: TestApi;
beforeAll(async () => {
  api = await TestApi.start();
});
beforeEach(() => api.reset());
afterAll(() => api.stop());

const save = (who: Who, other: object = {}) => api.as(who).post('/leads', { ...RINA, ...other });
const missing = '00000000-0000-4000-8000-000000000000';

describe('saving a lead', () => {
  test('saves a lead with all its details', async () => {
    const saved = await api.lead('karim');
    expect(await api.open(saved.id, 'karim')).toMatchObject(RINA);
  });

  test('starts a lead as New with its salesperson and date', async () => {
    const { id } = await api.lead('karim');
    expect(await api.open(id, 'karim')).toMatchObject({
      step: 'NEW',
      salesperson: { id: api.ids.karim, name: 'Karim' },
      cameInAt: '2026-12-09T04:00:00.000Z',
      version: 1,
      waiting: false,
      allowedSteps: ['PROPOSAL_SENT', 'LOST'],
    });
  });

  test('saves a lead without a note', async () => {
    expect((await api.lead('karim', { note: undefined })).note).toBeNull();
    expect((await api.lead('karim', { phone: '01711000001', note: '  ' })).note).toBeNull();
  });

  test('keeps Bangla names and notes as typed', async () => {
    const bangla = { name: 'নাসরিন সুলতানা', note: 'গায়ে হলুদের ফুল, ৫০টি মালা' };
    const { id } = await api.lead('karim', bangla);
    expect(await api.open(id, 'karim')).toMatchObject(bangla);
  });

  test('refuses a salesperson assigning a lead to someone else', async () => {
    const answer = await save('karim', { salespersonId: api.ids.sumi });
    expect(answer.status).toBe(422);
    expect(answer.body.fields).toEqual([
      { field: 'salespersonId', message: 'You can only add leads for yourself.' },
    ]);
    expect(await api.leadsWithPhone(RINA.phone)).toBe(0);
    expect((await save('karim', { salespersonId: api.ids.karim })).status).toBe(201);
  });

  test('lets the owner save a lead for a salesperson', async () => {
    const answer = await api
      .as('farhana')
      .post<LeadView>('/leads', { ...RINA, salespersonId: api.ids.karim });
    expect(answer.status).toBe(201);
    expect(answer.body.salesperson.name).toBe('Karim');
    expect((await api.list('karim')).total).toBe(1);
  });

  test('requires the owner to choose a salesperson', async () => {
    const answer = await save('farhana', { name: '' });
    expect(answer.status).toBe(422);
    expect(wrongFields(answer)).toEqual(['name', 'salespersonId']);
  });

  test('refuses a lead for someone who is not a salesperson', async () => {
    for (const salespersonId of [api.ids.farhana, missing, 'Karim', 7]) {
      const answer = await save('farhana', { salespersonId });
      expect(answer.status).toBe(422);
      expect(wrongFields(answer)).toEqual(['salespersonId']);
    }
    expect(await api.leadsWithPhone(RINA.phone)).toBe(0);
  });
});

describe('a phone that is already saved', () => {
  test.each([
    ['refuses a saved phone typed with a hyphen', '01711-000000'],
    ['refuses a saved phone typed with +880', '+8801711000000'],
  ])('%s', async (_name, phone) => {
    await api.lead('karim');
    const answer = await save('sumi', { phone });
    expect(answer.status).toBe(409);
    expect(answer.body.code).toBe('PHONE_SAVED');
    expect(wrongFields(answer)).toEqual(['phone']);
    expect((await api.list('farhana')).total).toBe(1);
  });

  test('does not reveal whose lead has the phone', async () => {
    const { id } = await api.lead('karim');
    const answer = await save('sumi', { name: 'Someone' });
    expect(answer.body.message).toBe('This phone is already saved. Ask the owner.');
    for (const secret of ['Rina', 'Karim', id, api.ids.karim]) {
      expect(answer.text).not.toContain(secret);
    }
  });

  test('tells the owner which lead has the phone', async () => {
    const { id } = await api.lead('karim');
    const answer = await save('farhana', { salespersonId: api.ids.sumi });
    expect(answer.status).toBe(409);
    expect(answer.body.message).toBe("This phone is already on Rina's lead, with Karim.");
    expect(answer.body.leadId).toBe(id);
  });
});

describe('wrong fields', () => {
  test('refuses a foreign number', async () => {
    const answer = await save('karim', { phone: '+919811000000' });
    expect(answer.status).toBe(422);
    expect(answer.body.fields).toEqual([
      { field: 'phone', message: 'Enter a Bangladesh mobile number, such as 01711000000.' },
    ]);
  });

  test('names every missing field', async () => {
    const some = await save('karim', { name: undefined, source: undefined });
    expect(some.status).toBe(422);
    expect(wrongFields(some)).toEqual(['name', 'source']);
    const all = await api.as('karim').post('/leads', {});
    expect(wrongFields(all).sort()).toEqual(['amount', 'name', 'phone', 'source']);
  });

  test('refuses an unknown source', async () => {
    const answer = await save('karim', { source: 'RADIO' });
    expect(answer.status).toBe(422);
    expect(wrongFields(answer)).toEqual(['source']);
  });

  test('refuses an amount that is not whole taka above zero', async () => {
    for (const amount of [0, -500, 99.5, 1_000_000_000, '50000', null]) {
      const answer = await save('karim', { amount });
      expect(answer.status).toBe(422);
      expect(wrongFields(answer)).toEqual(['amount']);
    }
  });

  test('accepts the smallest and largest amounts', async () => {
    expect((await save('karim', { amount: 1 })).status).toBe(201);
    expect((await save('karim', { phone: HASAN.phone, amount: 999_999_999 })).status).toBe(201);
    expect((await api.numbers('karim')).NEW).toEqual([2, 1_000_000_000]);
  });

  test('refuses a blank name', async () => {
    const answer = await save('karim', { name: '   ' });
    expect(answer.status).toBe(422);
    expect(answer.body.fields).toEqual([{ field: 'name', message: "Enter the customer's name." }]);
  });

  test('refuses text that is too long, or that the database cannot store', async () => {
    const long = await save('karim', { name: 'ক'.repeat(101), note: 'x'.repeat(1001) });
    expect(long.body.fields).toEqual([
      { field: 'name', message: 'Use 100 characters or fewer.' },
      { field: 'note', message: 'Use 1,000 characters or fewer.' },
    ]);
    const nul = await save('karim', { name: 'Ri\0na' });
    expect(nul.body.fields).toEqual([{ field: 'name', message: 'This value is not valid.' }]);
    expect((await save('karim', { name: 'ক'.repeat(100) })).status).toBe(201);
  });
});

describe('private leads', () => {
  test('hides a lead from another salesperson', async () => {
    const { id } = await api.lead('karim');
    for (const path of [`/leads/${id}`, `/leads/${id}/history`]) {
      const answer = await api.as('sumi').get(path);
      expect(answer.status).toBe(404);
      expect(answer.text).not.toContain('Rina');
    }
  });

  test('answers the same for a hidden lead and a missing lead', async () => {
    const { id } = await api.lead('karim');
    const hidden = await api.as('sumi').get(`/leads/${id}`);
    expect((await api.as('sumi').get(`/leads/${missing}`)).body).toEqual(hidden.body);
    expect((await api.as('sumi').get('/leads/7')).body).toEqual(hidden.body);
  });
});
