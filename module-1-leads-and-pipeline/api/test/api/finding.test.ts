import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import { HASAN, TestApi, wrongFields } from './test-api.js';

let api: TestApi;
beforeAll(async () => {
  api = await TestApi.start();
});
beforeEach(() => api.reset());
afterAll(() => api.stop());

describe('searching', () => {
  test('finds a lead by part of its phone', async () => {
    await api.lead('karim');
    await api.lead('karim', HASAN);
    expect(await api.names('karim', '01711')).toEqual(['Rina']);
  });

  test('finds a name whatever its capitals', async () => {
    await api.lead('karim');
    await api.lead('karim', HASAN);
    expect(await api.names('karim', 'rin')).toEqual(['Rina']);
    expect(await api.names('karim', ' RINA ')).toEqual(['Rina']);
  });

  test('finds a lead by part of a Bangla name', async () => {
    await api.lead('sumi', { name: 'নাসরিন' });
    await api.lead('sumi', HASAN);
    expect(await api.names('sumi', 'নাস')).toEqual(['নাসরিন']);
  });

  test('finds a Bangla name however its letters were typed', async () => {
    // One letter as a single character, and the same letter as two.
    await api.lead('sumi', { name: 'মো\u09DFাজ্জেম' });
    expect(await api.names('sumi', 'মো\u09AF\u09BCা')).toHaveLength(1);
  });

  test('ignores how a phone is typed in a search', async () => {
    await api.lead('karim');
    await api.lead('karim', HASAN);
    for (const typed of ['+880 1711-000', '8801711', '0171-1', '711 000']) {
      expect(await api.names('karim', typed)).toEqual(['Rina']);
    }
  });

  test('finds a phone searched in Bangla digits', async () => {
    await api.lead('karim');
    await api.lead('karim', HASAN);
    expect(await api.names('karim', '০১৭১১')).toEqual(['Rina']);
  });

  test("never finds another salesperson's lead", async () => {
    await api.lead('karim');
    for (const text of ['Rina', '01711000000', ''])
      expect(await api.names('sumi', text)).toEqual([]);
  });

  test('lists search results newest first', async () => {
    const days = [
      ['Rina A', '01711000001', '2026-12-05 10:00'],
      ['Rina B', '01711000002', '2026-12-01 10:00'],
      ['Rina C', '01711000003', '2026-12-08 10:00'],
    ] as const;
    for (const [name, phone, time] of days) {
      api.clock.set(time);
      await api.lead('karim', { name, phone });
    }
    expect(await api.names('karim', 'Rina')).toEqual(['Rina C', 'Rina A', 'Rina B']);
  });

  test('treats special characters in a search as plain text', async () => {
    await api.lead('karim');
    await api.lead('karim', { name: 'Half_50%\\off', phone: '01711000001' });
    for (const text of ['%', '_', '\\', '50%\\']) {
      expect(await api.names('karim', text)).toEqual(['Half_50%\\off']);
    }
    expect(await api.names('karim', "' or 1=1 --")).toEqual([]);
    expect(await api.names('karim', '\0')).toEqual([]);
  });
});

describe('lists', () => {
  test("lists only a salesperson's own leads", async () => {
    await api.leads('karim', [1, 2]);
    const own = await api.leads('sumi', [3, 4, 5]);
    const { items, total } = await api.list('sumi', `?salespersonId=${api.ids.karim}`);
    expect(total).toBe(3);
    expect(items.map((lead) => lead.id).sort()).toEqual(own.map((lead) => lead.id).sort());
  });

  test('lists every lead for the owner', async () => {
    await api.leads('karim', [1, 2]);
    await api.leads('sumi', [3]);
    expect(await api.list('farhana')).toMatchObject({ total: 3, page: 1, pageSize: 20 });
  });

  test('returns leads in pages with a total', async () => {
    const saved = await api.leads(
      'sumi',
      Array.from({ length: 25 }, (_, index) => index + 1),
    );
    const first = await api.list('sumi');
    const second = await api.list('sumi', '?page=2');
    expect([first.items.length, second.items.length, second.total]).toEqual([20, 5, 25]);
    // All came in at the same instant, and still no lead is repeated or left out.
    const seen = [...first.items, ...second.items].map((lead) => lead.id);
    expect(seen.sort()).toEqual(saved.map((lead) => lead.id).sort());
    expect(await api.list('sumi', '?page=9')).toMatchObject({ items: [], total: 25 });
  });

  test('puts the oldest leads on the last page', async () => {
    api.clock.set('2026-12-01 10:00');
    const [oldest] = await api.leads('sumi', [1]);
    api.clock.set('2026-12-02 10:00');
    await api.leads('sumi', [2, 3]);
    const { items } = await api.list('sumi', '?page=2&pageSize=2');
    expect(items.map((lead) => lead.id)).toEqual([oldest!.id]);
  });

  test('filters leads by step', async () => {
    const [one] = await api.leads('karim', [1, 2, 3]);
    await api.move('karim', one!.id, 'PROPOSAL_SENT');
    const { items } = await api.list('karim', '?step=PROPOSAL_SENT');
    expect(items.map((lead) => lead.id)).toEqual([one!.id]);
  });

  test('filters leads by salesperson for the owner', async () => {
    await api.leads('karim', [1, 2, 3, 4]);
    await api.leads('sumi', [5, 6, 7]);
    const { items, total } = await api.list('farhana', `?salespersonId=${api.ids.sumi}`);
    expect(total).toBe(3);
    expect(items.every((lead) => lead.salesperson.name === 'Sumi')).toBe(true);
    const nobody = '00000000-0000-4000-8000-000000000000';
    expect((await api.list('farhana', `?salespersonId=${nobody}`)).total).toBe(0);
  });

  test('refuses a page or step that is not valid', async () => {
    const wrong = {
      'page=0': 'page',
      'page=two': 'page',
      'pageSize=101': 'pageSize',
      'step=Sold': 'step',
      'waiting=yes': 'waiting',
      'salespersonId=karim': 'salespersonId',
      'q=a&q=b': 'q',
    };
    for (const [query, field] of Object.entries(wrong)) {
      const answer = await api.as('farhana').get(`/leads?${query}`);
      expect(answer.status).toBe(422);
      expect(wrongFields(answer)).toEqual([field]);
    }
  });

  test('filters leads by Waiting', async () => {
    api.clock.set('2026-12-01 10:00');
    const old = await api.leads('sumi', [1, 2, 3]);
    await api.move('sumi', old[2]!.id, 'LOST', { lostReason: 'NO_ANSWER' });
    api.clock.set('2026-12-09 10:00');
    await api.leads('sumi', [4, 5]);
    const { items, total } = await api.list('sumi', '?waiting=true');
    expect(total).toBe(2);
    expect(items.map((lead) => lead.amount).sort()).toEqual([1, 2]);
    expect(items.every((lead) => lead.waiting)).toBe(true);
    expect((await api.list('sumi', '?waiting=false')).total).toBe(5);
  });

  test('combines filters', async () => {
    const [one] = await api.leads('karim', [1, 2]);
    await api.move('karim', one!.id, 'PROPOSAL_SENT');
    expect((await api.list('farhana', '?q=rina&step=NEW&waiting=true')).total).toBe(0);
    expect(
      (await api.list('farhana', `?q=rina&step=NEW&salespersonId=${api.ids.karim}`)).total,
    ).toBe(1);
  });
});

describe('step numbers', () => {
  test('counts and totals the leads at a step', async () => {
    for (const lead of await api.leads('karim', [50000, 60000, 30000])) {
      await api.move('karim', lead.id, 'PROPOSAL_SENT');
    }
    expect((await api.numbers('farhana')).PROPOSAL_SENT).toEqual([3, 140000]);
  });

  test('shows a step that has no leads', async () => {
    await api.leads('karim', [50000]);
    expect(await api.numbers('farhana')).toEqual({
      NEW: [1, 50000],
      PROPOSAL_SENT: [0, 0],
      WON: [0, 0],
      LOST: [0, 0],
    });
  });

  test("counts only a salesperson's own leads", async () => {
    await api.leads('sumi', [20000]);
    await api.leads('karim', [50000, 40000]);
    expect((await api.numbers('sumi')).NEW).toEqual([1, 20000]);
  });

  test("moves a lead's amount with a hand-over", async () => {
    const [lead] = await api.leads('sumi', [20000]);
    await api.leads('karim', [50000, 40000]);
    await api.handOver('farhana', lead!.id, 'karim');
    expect((await api.numbers('sumi')).NEW).toEqual([0, 0]);
    expect((await api.numbers('karim')).NEW).toEqual([3, 110000]);
  });
});
