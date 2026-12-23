import { expect, test, type APIRequestContext } from '@playwright/test';
import { compose, query } from './stack.ts';

const PEOPLE = ['shirin', 'rubel', 'jamal', 'shirin.akter', 'kamal', 'farida'];

async function signIn(request: APIRequestContext, name: string) {
  const answer = await request.post('/api/auth/login', {
    data: { email: `${name}@acme.test`, password: process.env.E2E_PASSWORD },
  });
  expect(answer.status()).toBe(200);
  const { token } = (await answer.json()) as { token: string };
  return { authorization: `Bearer ${token}` };
}

const percentile = (times: number[], share: number) =>
  Math.round([...times].sort((a, b) => a - b)[Math.ceil(times.length * share) - 1]!);

test('NFR-API-03 prints a letter within 3 seconds, the first one included', async ({ request }) => {
  const headers = await signIn(request, 'shirin');
  const id = query(
    "select min(r.id) from leave_requests r join users u on u.id = r.user_id where u.email = 'shirin@acme.test' and r.status = 'approved'",
  );
  const times: number[] = [];
  for (let i = 0; i < 4; i++) {
    const start = performance.now();
    const answer = await request.get(`/api/leave-requests/${id}/letter`, { headers });
    expect(answer.status()).toBe(200);
    expect((await answer.body()).subarray(0, 5).toString()).toBe('%PDF-');
    times.push(Math.round(performance.now() - start));
  }
  console.log(`letter: first ${times[0]} ms, then ${times.slice(1).join(', ')} ms`);
  expect(Math.max(...times)).toBeLessThan(3000);
});

test('NFR-API-02 answers 95% of calls within 500 ms with 1,000 more requests', async ({
  request,
}) => {
  expect(Number(query('select count(*) from leave_requests'))).toBeGreaterThanOrEqual(1000);
  const times = new Map<string, number[]>();
  const timed = async (name: string, call: () => Promise<{ status(): number }>) => {
    const start = performance.now();
    const answer = await call();
    expect(answer.status(), name).toBeLessThan(300);
    times.set(name, [...(times.get(name) ?? []), performance.now() - start]);
  };
  const preview = { leave_type_id: 1, start_date: '2027-06-06', end_date: '2027-06-08' };

  /** What a person does in one visit, with the pauses of a fast reader. */
  const visit = async (n: number) => {
    const name = PEOPLE[n % PEOPLE.length]!;
    let headers = {};
    await timed('sign in', async () => {
      const answer = await request.post('/api/auth/login', {
        data: { email: `${name}@acme.test`, password: process.env.E2E_PASSWORD },
      });
      const { token } = (await answer.json()) as { token: string };
      headers = { authorization: `Bearer ${token}` };
      return answer;
    });
    const get = (path: string) =>
      timed(`GET ${path}`, () => request.get(`/api${path}`, { headers }));
    for (let round = 0; round < 3; round++) {
      await get('/leave-requests');
      await get('/me/balances');
      await get('/leave-types');
      await timed('preview', () =>
        request.post('/api/leave-requests/preview', { headers, data: preview }),
      );
      await new Promise((resolve) => setTimeout(resolve, 300 + 40 * n));
    }
  };
  // 20 people within the same few seconds (NFR-API-01).
  await Promise.all(
    Array.from({ length: 20 }, async (_, n) => {
      await new Promise((resolve) => setTimeout(resolve, n * 250));
      await visit(n);
    }),
  );
  for (const [name, list] of times) {
    console.log(
      `${name}: ${list.length} calls, half within ${percentile(list, 0.5)} ms, 95% within ${percentile(list, 0.95)} ms, slowest ${percentile(list, 1)} ms`,
    );
  }
  const all = [...times.values()].flat();
  console.log(`all: ${all.length} calls, 95% within ${percentile(all, 0.95)} ms`);
  expect(percentile(all, 0.95)).toBeLessThan(500);
});

test('NFR-WEB-01 makes Sign in usable within 3 seconds on slow 4G', async ({ browser }) => {
  const times: number[] = [];
  for (let i = 0; i < 3; i++) {
    const context = await browser.newContext();
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 150,
      downloadThroughput: 1_600_000 / 8,
      uploadThroughput: 750_000 / 8,
    });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const start = performance.now();
    await page.goto('/', { waitUntil: 'commit' });
    await page.getByLabel('Email').fill('shirin@acme.test');
    times.push(Math.round(performance.now() - start));
    await context.close();
  }
  console.log(`sign in usable after ${times.join(', ')} ms`);
  expect(Math.max(...times)).toBeLessThan(3000);
});

test('NFR-WEB-06 and NFR-WEB-10 send the caching and security headers', async ({ request }) => {
  const page = await request.get('/my-requests');
  expect(page.status()).toBe(200);
  const headers = page.headers();
  expect(headers['cache-control']).toBe('no-cache');
  expect(headers['x-content-type-options']).toBe('nosniff');
  expect(headers['referrer-policy']).toBe('no-referrer');
  expect(headers['content-security-policy']).toContain("default-src 'none'");
  expect(headers['content-security-policy']).toContain("script-src 'self';");
  expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
  const script = /\/assets\/[^"]+\.js/.exec(await page.text())![0];
  expect((await request.get(script)).headers()['cache-control']).toContain('max-age=31536000');
});

test('NFR-WEB-11 keeps searched names out of the web log, also when the API is down', async ({
  request,
}) => {
  const search = '/api/employees?q=searchedname';
  expect((await request.get(search)).status()).toBe(401);
  compose(['stop', 'api']);
  expect((await request.get('/')).status()).toBe(200);
  // 502 or 504, as the container is gone or only silent.
  expect([502, 504]).toContain((await request.get(search)).status());
  compose(['up', '-d', '--wait', 'api']);
  const log = compose(['logs', 'web']);
  expect(log).toMatch(/GET \/api\/employees 50[24]/);
  expect(log).not.toContain('searchedname');
});

test('NFR-API-07 and NFR-API-22 keep the data and seed only once when containers are made again', async ({
  request,
}) => {
  const counts = () =>
    query('select (select count(*) from leave_requests), (select count(*) from users)');
  const before = counts();
  compose(['down']);
  compose(['up', '-d', '--wait']);
  expect(counts()).toBe(before);
  await signIn(request, 'shirin');
});
