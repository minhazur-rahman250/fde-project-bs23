import { readFile } from 'node:fs/promises';
import { afterAll, beforeAll, beforeEach, describe, expect, jest, test } from '@jest/globals';
import type { Router } from 'express';
import request from 'supertest';
import { buildDocument } from '../../src/common/openapi.js';
import { openapiFile, openapiText } from '../../src/common/openapi-file.js';
import { PASSWORD, RINA, TestApi } from './test-api.js';

let api: TestApi;
beforeAll(async () => {
  api = await TestApi.start();
});
beforeEach(() => api.reset());
afterAll(() => api.stop());

interface Layer {
  route?: { path: string; methods: Record<string, boolean> };
}

/** Every route the running API answers, except the documentation and the logger's catch-all. */
function routes(): string[] {
  const { router } = api.app.getHttpAdapter().getInstance() as { router: Router };
  return (router.stack as Layer[])
    .flatMap(({ route }) =>
      route ? Object.keys(route.methods).map((method) => `${method} ${route.path}`) : [],
    )
    .filter((route) => !/ \/(docs|\{\*splat\})/.test(route));
}

describe('routes', () => {
  test('are all closed without a token, except sign-in and health', async () => {
    const open = [];
    for (const route of routes()) {
      const [method, path] = route.split(' ') as ['get', string];
      const answer = await api.call('', method, path.replace(':id', RINA.phone));
      if (answer.status !== 401) open.push(route);
    }
    expect(open.sort()).toEqual(['get /health', 'post /auth/login']);
  });

  test('are all described in the API contract', () => {
    const described = Object.entries(buildDocument(api.app).paths).flatMap(([path, methods]) =>
      Object.keys(methods).map((method) => `${method} ${path.replace('{id}', ':id')}`),
    );
    expect(described.sort()).toEqual(routes().sort());
    expect(described).toHaveLength(12);
  });

  test('match the committed contract; run "npm run openapi" when this fails', async () => {
    const committed = await readFile(openapiFile, 'utf8');
    expect(committed.replaceAll('\r\n', '\n')).toBe(openapiText(api.app));
  });
});

describe('answers from before our own rules', () => {
  const send = (body: string) =>
    request(api.app.getHttpServer())
      .post('/auth/login')
      .set('content-type', 'application/json')
      .send(body);

  test('an address that does not exist is 404', async () => {
    expect((await api.call('', 'get', '/prices')).body).toEqual({
      statusCode: 404,
      code: 'NOT_FOUND',
      message: 'This address was not found.',
    });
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
});

describe('health and headers', () => {
  test('is healthy only while the database answers', async () => {
    expect((await api.call('', 'get', '/health')).body).toEqual({ status: 'ok' });
    const away = jest.spyOn(api.database, 'ping').mockRejectedValue(new Error('away'));
    expect((await api.call('', 'get', '/health')).status).toBe(500);
    away.mockRestore();
  });

  test("lets only the web app's own address read answers in a browser", async () => {
    const { headers } = await request(api.app.getHttpServer())
      .get('/health')
      .set('origin', 'http://elsewhere.test');
    expect(headers['access-control-allow-origin']).toBe('http://localhost:5171');
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['x-powered-by']).toBeUndefined();
  });
});

test('logs hold no password, token, email, phone, name or note', async () => {
  const signedIn = await api.signIn({ email: 'karim@acme.test', password: PASSWORD });
  await api.signIn({ email: 'karim@acme.test', password: 'Wrong#1' });
  const lead = await api.lead('karim');
  await api.as('sumi').post('/leads', RINA);
  await api.list('karim', `?q=${RINA.phone}`);
  await api.names('karim', RINA.name);
  await api.move('karim', lead.id, 'PROPOSAL_SENT');
  await api.call('', 'get', `/${RINA.phone}`);
  const log = api.logs.join('');
  expect(api.logs.length).toBeGreaterThanOrEqual(8);
  expect(log).toContain('"route":"/leads/:id/step"');
  expect(log).toContain(`"userId":"${api.ids.karim}"`);
  const { token } = signedIn.body as unknown as { token: string };
  const secrets = [PASSWORD, 'Wrong#1', token, 'Bearer', '@acme', RINA.phone, RINA.name, RINA.note];
  for (const secret of secrets) expect(log).not.toContain(secret);
});
