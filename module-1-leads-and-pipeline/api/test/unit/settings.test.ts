import { randomBytes } from 'node:crypto';
import { expect, test } from '@jest/globals';
import { SystemClock } from '../../src/common/clock.js';
import { readSettings } from '../../src/common/settings.js';

const complete = {
  DATABASE_URL: 'postgres://blooms:example@127.0.0.1:5441/blooms_leads',
  JWT_SECRET: randomBytes(24).toString('hex'),
  SEED_USER_PASSWORD: 'Lilies#2026',
};

test('fills in the settings that have a usual value', () => {
  expect(readSettings(complete)).toMatchObject({
    port: 3101,
    webOrigin: 'http://localhost:5171',
    logLevel: 'info',
  });
});

test.each([
  ['DATABASE_URL', ''],
  ['JWT_SECRET', ''],
  ['JWT_SECRET', 'too-short-to-be-safe'],
  ['SEED_USER_PASSWORD', 'short'],
  ['SEED_USER_PASSWORD', 'ফুল'.repeat(9)],
  ['WEB_ORIGIN', 'http://localhost:5171/'],
  ['API_PORT', 'web'],
  ['LOG_LEVEL', 'loud'],
])('refuses to start with %s set to %p, without showing the value', (name, value) => {
  const read = () => readSettings({ ...complete, [name]: value });
  expect(read).toThrow(name);
  if (value.length > 5) expect(read).not.toThrow(value);
});

test('names every wrong setting together', () => {
  expect(() => readSettings({})).toThrow(/DATABASE_URL.*JWT_SECRET.*SEED_USER_PASSWORD/);
});

test('the clock gives the present time', () => {
  expect(Math.abs(new SystemClock().now().getTime() - Date.now())).toBeLessThan(1000);
});
