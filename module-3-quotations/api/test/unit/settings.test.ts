import { randomBytes } from 'node:crypto';
import { describe, expect, test } from '@jest/globals';
import { SystemClock } from '../../src/common/clock.js';
import { readOwnerSettings, readSettings } from '../../src/common/settings.js';

const secret = () => randomBytes(24).toString('hex');
const complete = {
  DATABASE_URL: 'postgres://furniture_app:example@127.0.0.1:5443/furniture',
  DATABASE_CA_FILE: 'server.crt',
  JWT_SECRET: secret(),
  TWO_STEP_SECRET: secret(),
};
const owner = {
  OWNER_DATABASE_URL: 'postgres://furniture_owner:example@127.0.0.1:5443/furniture',
  DATABASE_CA_FILE: 'server.crt',
  APP_DB_PASSWORD: secret(),
  SEED_USER_PASSWORD: 'Teakwood#2026',
};

describe('the settings of the API', () => {
  test('have usual values where that is safe', () => {
    expect(readSettings(complete)).toMatchObject({
      port: 3103,
      webOrigin: 'http://localhost:5173',
      logLevel: 'info',
    });
  });

  test.each([
    ['DATABASE_URL', ''],
    ['DATABASE_CA_FILE', ''],
    ['JWT_SECRET', 'too-short-to-be-safe'],
    ['TWO_STEP_SECRET', 'change-me'],
    ['WEB_ORIGIN', 'http://localhost:5173/'],
    ['API_PORT', '99999'],
    ['LOG_LEVEL', 'loud'],
  ])('refuse %s set to %p, without showing the value', (name, value) => {
    const read = () => readSettings({ ...complete, [name]: value });
    expect(read).toThrow(name);
    if (name.includes('SECRET')) expect(read).not.toThrow(value);
  });

  test('are all named together when they are missing', () => {
    expect(() => readSettings({})).toThrow(
      /DATABASE_URL.*DATABASE_CA_FILE.*JWT_SECRET.*TWO_STEP_SECRET/,
    );
  });
});

describe('the settings for preparing the database', () => {
  test('are accepted when they are complete', () => {
    expect(readOwnerSettings(owner).seedUserPassword).toBe('Teakwood#2026');
  });

  test.each([
    ['SEED_USER_PASSWORD', 'change-me-short'.slice(0, 7)],
    ['SEED_USER_PASSWORD', 'password123'],
    ['APP_DB_PASSWORD', "it's; drop table"],
    ['APP_DB_PASSWORD', 'short'],
  ])('refuse %s set to %p', (name, value) => {
    expect(() => readOwnerSettings({ ...owner, [name]: value })).toThrow(name);
  });
});

test('the clock gives the present time', () => {
  expect(Math.abs(new SystemClock().now().getTime() - Date.now())).toBeLessThan(1000);
});
