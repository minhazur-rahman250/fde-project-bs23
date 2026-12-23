import { afterAll, beforeAll, expect, jest, test } from '@jest/globals';
import { TestApi, badFields, NOT_FOUND } from './harness.js';

let api: TestApi;
beforeAll(async () => void (api = await TestApi.start()));
afterAll(() => api.stop());

test('answers health without a sign-in, and 503 when the database does not answer', async () => {
  const well = await api.anyone.get('/health');
  expect([well.status, well.body]).toEqual([200, { status: 'ok' }]);
  const ping = jest.spyOn(api.database, 'ping').mockRejectedValue(new Error('down'));
  const unwell = await api.anyone.get('/health');
  ping.mockRestore();
  expect([unwell.status, unwell.body]).toEqual([503, { status: 'unavailable' }]);
});

test('answers an unexpected error with no detail and logs only its kind', async () => {
  const find = jest.spyOn(api.database.db, 'select').mockImplementation(() => {
    throw new Error('secret select * from users');
  });
  const answer = await api.as('nasrin').get('/teams');
  find.mockRestore();
  expect([answer.status, answer.body]).toEqual([
    500,
    { statusCode: 500, message: 'Something went wrong.' },
  ]);
  expect(api.logs.join()).toContain('unexpected error');
  expect(api.logs.join()).not.toContain('secret');
});

test('refuses unknown fields, broken JSON, lists and bodies over 100 KB with 422', async () => {
  const post = (body: string) =>
    api.anyone.post('/auth/login').set('content-type', 'application/json').send(body);
  const unknown = await post('{"email":"a@b.c","password":"x","admin":true}');
  expect(unknown.status).toBe(422);
  expect(badFields(unknown.body)).toEqual(['admin']);
  for (const body of ['{"email":', '[]', '[{"email":"a"}]', `{"email":"${'x'.repeat(101_000)}"}`]) {
    expect((await post(body)).status).toBe(422);
  }
});

test('refuses unknown fields on routes that check the body themselves', async () => {
  const answer = await api.as('shirin').post('/leave-requests', { user_id: 1 });
  expect(badFields(answer.body)).toContain('user_id');
});

test('answers 404 for unknown paths and for ids that cannot exist', async () => {
  expect((await api.anyone.get('/nothing')).body).toEqual(NOT_FOUND);
  for (const id of ['abc', '0', '-1', '99999999999', '2147483648']) {
    expect((await api.as('nasrin').get(`/leave-requests/${id}`)).body).toEqual(NOT_FOUND);
  }
});

test('allows only the web app to call from a browser, with security headers', async () => {
  const answer = await api.anyone.get('/health').set('origin', 'http://evil.test');
  expect(answer.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  expect(answer.headers['x-content-type-options']).toBe('nosniff');
  expect(answer.headers['x-frame-options']).toBe('SAMEORIGIN');
  expect(answer.headers['x-powered-by']).toBeUndefined();
});

test('logs requests without names, tokens or search text', async () => {
  api.logs.length = 0;
  await api.as('nasrin').get('/employees?q=Jamal');
  const lines = api.logs.join();
  expect(lines).toContain('"path":"/employees"');
  expect(lines).not.toMatch(/Jamal|Bearer|eyJ/);
});

test('serves Swagger UI', async () => {
  expect((await api.anyone.get('/docs/')).text).toContain('swagger-ui');
});
