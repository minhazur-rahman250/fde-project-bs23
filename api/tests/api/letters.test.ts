import { afterAll, beforeAll, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { eq } from 'drizzle-orm';
import puppeteer, { type Browser } from 'puppeteer';
import { users } from '../../src/database/schema.js';
import { LetterPrinter } from '../../src/modules/letters/letter-printer.js';
import { type Answer, NOT_FOUND, TestApi, type Who } from './harness.js';
import { pdfText, pdftotext } from './pdf-text.js';

let api: TestApi;
beforeAll(async () => void (api = await TestApi.start({ realPrinter: true })));
beforeEach(() => api.reset());
afterAll(() => api.stop());

const letter = (who: Who, id: number) =>
  api.as(who).get(`/leave-requests/${id}/letter`).buffer(true).responseType('blob');
const asBuffer = (answer: Answer) => answer.body as unknown as Buffer;
const oneLine = (text: string) => text.replace(/\s+/g, ' ');
const approved = (who: Who = 'shirin') => api.approved(who, '2027-01-07', '2027-01-11');

describe('US-21 letter', () => {
  test('AC-21.1 produces a PDF letter with every field', async () => {
    const { id } = await approved();
    const answer = await letter('shirin', id);
    expect(answer.status).toBe(200);
    expect(answer.headers['content-type']).toBe('application/pdf');
    expect(answer.headers['content-disposition']).toContain(`leave-letter-${id}.pdf`);
    const text = oneLine(pdfText(asBuffer(answer)));
    expect(text).toContain('Acme Textiles');
    expect(text).toContain('Date: 22 Dec 2026');
    expect(text).toContain('Dear শিরিন আক্তার,');
    expect(text).toContain(
      'Your Casual leave from 7 Jan 2027 to 11 Jan 2027 (3 working days) has been approved.',
    );
    expect(text).toContain('Approved by: Kamal Hossain');
  });

  test('AC-21.2 lets the decider and HR download the letter', async () => {
    const { id } = await approved();
    expect((await letter('kamal', id)).status).toBe(200);
    expect((await letter('nasrin', id)).status).toBe(200);
  });

  test('AC-21.3 hides a letter from anyone else', async () => {
    const { id } = await approved();
    for (const who of ['jamal', 'farida', 'rubel'] as const) {
      const answer = await api.as(who).get(`/leave-requests/${id}/letter`);
      expect([answer.status, answer.body]).toEqual([404, NOT_FOUND]);
    }
  });

  test('AC-21.4 has no letter for a request that is not approved', async () => {
    const pending = await api.pending('shirin', '2027-01-07', '2027-01-11');
    const rejected = await api.rejected('shirin', '2027-01-17', '2027-01-18');
    for (const { id } of [pending, rejected]) {
      const answer = await api.as('shirin').get(`/leave-requests/${id}/letter`);
      expect(answer.status).toBe(404);
      expect(answer.body.message).toBe('No letter: this request is not approved.');
    }
  });
});

describe('US-22 names', () => {
  test('AC-22.1 prints a Bangla name correctly in the letter', async () => {
    const { id } = await approved();
    const pdf = asBuffer(await letter('shirin', id));
    expect(pdfText(pdf)).toContain('শিরিন আক্তার');
    expect(pdf.toString('latin1')).toMatch(/\/FontName \/\w+\+NotoSansBengali/);
    // When pdftotext is installed, an independent reader must agree.
    const second = pdftotext(pdf);
    if (second !== null) expect(second).toContain('শিরিন আক্তার');
  });

  test('AC-22.2 prints an English name correctly in the letter', async () => {
    const { id } = await approved('shirin.akter');
    expect(pdfText(asBuffer(await letter('shirin.akter', id)))).toContain('Shirin Akter');
  });

  test('prints markup in a name as plain text', async () => {
    const { db } = api.database;
    const byId = eq(users.id, api.id('rubel'));
    await db.update(users).set({ name: '<b>&amp;</b>' }).where(byId);
    const { id } = await approved('rubel');
    const pdf = asBuffer(await letter('rubel', id));
    await db.update(users).set({ name: 'রুবেল মিয়া' }).where(byId);
    expect(pdfText(pdf)).toContain('Dear <b>&amp;</b>,');
  });
});

describe('US-23 never an unfilled letter', () => {
  test('AC-23.2 refuses to produce a letter with a missing field', async () => {
    const { id } = await approved();
    const { db } = api.database;
    const byId = eq(users.id, api.id('kamal'));
    await db.update(users).set({ name: '' }).where(byId);
    const answer = await api.as('shirin').get(`/leave-requests/${id}/letter`);
    await db.update(users).set({ name: 'Kamal Hossain' }).where(byId);
    expect(answer.status).toBe(500);
    expect(answer.body).toEqual({
      statusCode: 500,
      message: 'The letter could not be produced.',
    });
    const line = api.logs.find((entry) => entry.includes('letter field missing'))!;
    expect(line).toContain('decider_name');
    expect(line).not.toMatch(/শিরিন|wedding|acme\.test/);
    expect(await api.status(id)).toBe('approved');
  });
});

describe('the printer', () => {
  test('prints several letters at once and starts Chromium again after a crash', async () => {
    const launch = jest.spyOn(puppeteer, 'launch');
    const printer = api.app.get(LetterPrinter, { strict: false });
    const prints = await Promise.all(
      ['a\nb\nc', 'd\ne\nf', 'g\nh\ni'].map((t) => printer.print(t)),
    );
    expect(prints.map((pdf) => pdf.subarray(0, 5).toString())).toEqual(['%PDF-', '%PDF-', '%PDF-']);
    const { browser } = printer as unknown as { browser: Promise<Browser> };
    (await browser).process()!.kill('SIGKILL');
    expect((await printer.print('after\nthe\ncrash')).subarray(0, 5).toString()).toBe('%PDF-');
    expect(launch.mock.calls.length).toBeGreaterThanOrEqual(1);
    launch.mockRejectedValue(new Error('no browser'));
    (await (printer as unknown as { browser: Promise<Browser> }).browser)
      .process()!
      .kill('SIGKILL');
    await expect(printer.print('never\nprinted')).rejects.toThrow(
      'The letter could not be produced.',
    );
    launch.mockRestore();
  });
});
