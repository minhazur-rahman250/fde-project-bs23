import { describe, expect, jest, test } from '@jest/globals';
import { waitForDatabase } from '../../src/database/database.js';
import { workingRun } from '../../src/database/seed.js';
import { escapeHtml } from '../../src/modules/letters/letter-printer.js';
import { Semaphore } from '../../src/modules/letters/semaphore.js';
import { dhakaDate, FixedClock, SystemClock } from '../../src/platform/clock.js';
import { AppConfig } from '../../src/platform/config.js';
import { errorKind, redact } from '../../src/platform/logger.js';

const env = {
  DATABASE_URL: 'postgres://acme:hidden@127.0.0.1:5433/acme_leave',
  JWT_SECRET: 'k'.repeat(32),
};

describe('settings', () => {
  test('uses the documented defaults', () => {
    expect(new AppConfig(env)).toMatchObject({
      port: 3000,
      logLevel: 'info',
      webOrigin: 'http://localhost:5173',
      chromiumSandbox: true,
    });
  });
  test.each([
    ['DATABASE_URL', undefined],
    ['DATABASE_URL', 'mysql://hidden'],
    ['DATABASE_URL', 'pglite://memory'],
    ['JWT_SECRET', undefined],
    ['JWT_SECRET', 'hidden'.padEnd(31, 'x')],
    ['WEB_ORIGIN', 'hidden'],
    ['API_PORT', 'hidden'],
    ['LOG_LEVEL', 'hidden'],
    ['FIXED_TODAY', '2026-12-22'],
  ])('stops on a wrong %s and names only the setting', (name, value) => {
    const start = () => new AppConfig({ ...env, [name]: value });
    expect(start).toThrow(name);
    expect(start).not.toThrow(/hidden/);
  });
  test('allows a fixed date and an in-memory database only in tests', () => {
    const testing = { ...env, NODE_ENV: 'test', DATABASE_URL: 'pglite://memory' };
    expect(new AppConfig({ ...testing, FIXED_TODAY: '2026-12-22' }).fixedToday).toBe('2026-12-22');
    expect(() => new AppConfig({ ...testing, FIXED_TODAY: 'soon' })).toThrow('FIXED_TODAY');
  });
});

describe('clock', () => {
  test('changes the date at midnight in Dhaka, which is 18:00 UTC', () => {
    expect(dhakaDate(new Date('2026-12-21T17:59:59Z'))).toBe('2026-12-21');
    expect(dhakaDate(new Date('2026-12-21T18:00:00Z'))).toBe('2026-12-22');
    expect(new FixedClock('2026-12-22').today()).toBe('2026-12-22');
    expect(Math.abs(new SystemClock().now().getTime() - Date.now())).toBeLessThan(1000);
  });
});

describe('logger', () => {
  test('hides private values at any depth', () => {
    const entry = {
      id: 7,
      user: { Name: 'Shirin', email: 'x', list: [{ reason: 'x', comment: 'x', year: 2027 }] },
      headers: { authorization: 'x', cookie: 'x' },
      password: 'x',
      token: null,
      socket: new Map([['password', 'x']]),
    };
    expect(redact(entry)).toEqual({
      id: 7,
      user: {
        Name: '[redacted]',
        email: '[redacted]',
        list: [{ reason: '[redacted]', comment: '[redacted]', year: 2027 }],
      },
      headers: { authorization: '[redacted]', cookie: '[redacted]' },
      password: '[redacted]',
      token: '[redacted]',
      socket: '[object]',
    });
  });
  test('names the kind of an error without its message', () => {
    const cause = Object.assign(new Error('Key (email)=(x)'), { code: '23505' });
    const error = new Error('Failed query with params: Shirin', { cause });
    expect(errorKind(error)).toEqual({ kind: 'Error', code: '23505' });
    expect(redact({ error })).toEqual({ error: { kind: 'Error', code: '23505' } });
    expect(errorKind('text')).toEqual({ kind: 'string' });
  });
});

describe('waiting for the database', () => {
  test('tries again until it answers', async () => {
    const ping = jest
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(new Error())
      .mockResolvedValue();
    const log = jest.fn();
    await waitForDatabase({ ping }, log, 1);
    expect(log.mock.calls).toEqual([['database not ready, try 1 of 30']]);
  });
  test('gives up after 30 tries', async () => {
    const ping = jest.fn<() => Promise<void>>().mockRejectedValue(new Error());
    await expect(waitForDatabase({ ping }, () => undefined, 1)).rejects.toThrow(
      'Database not reachable after 60 seconds',
    );
    expect(ping).toHaveBeenCalledTimes(30);
  });
});

describe('semaphore', () => {
  test('lets the next in line in, and gives up after the wait', async () => {
    const semaphore = new Semaphore(1, 20);
    const first = await semaphore.acquire();
    const waiting = semaphore.acquire();
    first!();
    first!();
    const second = await waiting;
    expect(second).not.toBeNull();
    expect(await semaphore.acquire()).toBeNull();
    second!();
    expect(await semaphore.acquire()).not.toBeNull();
  });
});

test('escapes markup', () => {
  expect(escapeHtml('<a href="x">&')).toBe('&lt;a href=&quot;x&quot;&gt;&amp;');
});

test('seeds requests on working days only', () => {
  // 7 January 2027 is a Thursday, so two days in a row start on the Sunday after.
  expect(workingRun('2027-01-07', 2)).toEqual({ start: '2027-01-10', end: '2027-01-11' });
  expect(workingRun('2027-01-07', 1)).toEqual({ start: '2027-01-07', end: '2027-01-07' });
});
