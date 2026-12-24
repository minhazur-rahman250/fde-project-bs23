import { readFile } from 'node:fs/promises';
import { describe, expect, jest, test } from '@jest/globals';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { buildDocument } from '../../src/common/openapi.js';
import { openapiFile, openapiText } from '../../src/common/openapi-file.js';
import { SETTINGS, type Settings } from '../../src/common/settings.js';
import { routesOf } from './routes.js';
import { HASAN, PASSWORD } from './test-api.js';
import { useApi } from './use-api.js';

const api = useApi();

describe('the API contract', () => {
  test('describes every route', () => {
    const described = Object.entries(buildDocument(api().app).paths).flatMap(([path, methods]) =>
      Object.keys(methods).map((method) => `${method} ${path.replace('{id}', ':id')}`),
    );
    const routes = routesOf(api().app).map(({ method, path }) => `${method} ${path}`);
    expect(described.sort()).toEqual(routes.sort());
  });

  test('matches the committed file; run "npm run openapi" when this fails', async () => {
    const committed = await readFile(openapiFile, 'utf8');
    expect(committed.replaceAll('\r\n', '\n')).toBe(openapiText(api().app));
  });
});

test('refuses tokens that were not made for this API', async () => {
  const { jwtSecret } = api().app.get<Settings>(SETTINGS, { strict: false });
  const real = await api().tokenOf('rafiq');
  const { sid } = new JwtService().decode<{ sid: string }>(real);
  const name = 'module-3-quotations';
  const usual = { secret: jwtSecret, issuer: name, audience: `${name}-web` };
  const exp = Math.floor(api().clock.now().getTime() / 1000) + 60;
  const statusWith = async (claims: object, options: object) => {
    const token = new JwtService().sign({ exp, ...claims }, { ...usual, ...options });
    return (await api().withToken(token).get('/me')).status;
  };
  expect(await statusWith({ sid }, {})).toBe(200);
  expect(await statusWith({ sid }, { secret: 'x'.repeat(32) })).toBe(401);
  expect(await statusWith({ sid }, { issuer: 'elsewhere' })).toBe(401);
  expect(await statusWith({ sid }, { audience: 'elsewhere' })).toBe(401);
  expect(await statusWith({ sid: 'nonsense' }, {})).toBe(401);
});

describe('answers from before our own rules', () => {
  const send = (body: string) =>
    request(api().app.getHttpServer())
      .post('/auth/sign-in')
      .set('content-type', 'application/json')
      .send(body);

  test('an address that does not exist is 404', async () => {
    const { status, body } = await api().call('', 'get', '/stock');
    expect(status).toBe(404);
    expect(body).toMatchObject({ code: 'NOT_FOUND' });
  });

  test('a body that is not readable is 400', async () => {
    const answer = await send('{"email":');
    expect(answer.status).toBe(400);
    expect(answer.body).toMatchObject({ code: 'BAD_REQUEST' });
  });

  test('a body over 100 kilobytes is 413', async () => {
    const answer = await send(JSON.stringify({ email: 'x'.repeat(101 * 1024) }));
    expect(answer.status).toBe(413);
    expect(answer.body).toMatchObject({ code: 'TOO_LARGE' });
  });

  test('a list instead of a form names the missing fields', async () => {
    expect((await send('[]')).status).toBe(422);
  });
});

describe('health and headers', () => {
  test('is healthy only while the database answers', async () => {
    expect((await api().call('', 'get', '/health')).body).toEqual({ status: 'ok' });
    const away = jest.spyOn(api().database, 'ping').mockRejectedValue(new Error('secret words'));
    const { status, body, text } = await api().call('', 'get', '/health');
    expect(status).toBe(500);
    expect(body.code).toBe('UNEXPECTED');
    expect(text + api().logs.join('')).not.toContain('secret words');
    expect(api().logs.join('')).toContain('platform.test');
    away.mockRestore();
  });

  test("lets only the web app's own address read answers in a browser", async () => {
    const { headers } = await request(api().app.getHttpServer())
      .get('/health')
      .set('origin', 'http://elsewhere.test');
    expect(headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['strict-transport-security']).toContain('max-age=');
    expect(headers['x-powered-by']).toBeUndefined();
  });
});

test('logs hold no password, token, email, phone, name or note', async () => {
  const token = await api().tokenOf('rafiq');
  await api().signIn('rafiq', 'Wrong#2026');
  await api().deals('rafiq', `?q=${HASAN.phone}`);
  await api().deals('rafiq', '?q=hasan');
  const { id } = await api().deal('rafiq');
  const waiting = await api().did('rafiq', await api().draft('rafiq', id, [['dining']]), 'ask');
  await api().did('farida', waiting, 'approve');
  await api().lose('rafiq', id, 'bought elsewhere');
  await api().call('', 'get', `//${HASAN.phone}`);
  const log = api().logs.join('');
  const lines = api().logs.map((line) => JSON.parse(line) as Record<string, unknown>);
  expect(lines.every((line) => 'level' in line && 'time' in line && 'msg' in line)).toBe(true);
  expect(log).toContain('"route":"/quotations/:id/approve"');
  expect(log).toContain(`"userId":"${api().ids.rafiq}"`);
  for (const event of ['SIGNED_IN', 'SIGN_IN_FAILED', 'QUOTATION_APPROVED']) {
    const found = lines.find((line) => line.event === event);
    expect(found?.req).toMatchObject({ id: expect.any(String) });
  }
  const secrets = [
    PASSWORD,
    'Wrong#2026',
    token,
    'Bearer',
    '@acme',
    HASAN.phone,
    'asan',
    HASAN.note,
    'elsewhere',
    'Dining',
    'Rafiq',
  ];
  for (const secret of secrets) expect(log).not.toContain(secret);
});
