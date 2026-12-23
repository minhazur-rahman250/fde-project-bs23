import { chromium } from '@playwright/test';

/** Measures the app that runs in Docker with the data of data.sql. */
const WEB = process.env.SPEED_WEB ?? 'http://localhost:5172';
const REQUESTS = 200;
const password = process.env.SEED_USER_PASSWORD;

const PATHS = {
  'overdue calls': '/calls?list=OVERDUE',
  'calls of today': '/calls?list=TODAY',
  'upcoming calls, a late page': '/calls?list=UPCOMING&page=200',
  'calls done this week': '/calls?list=DONE_THIS_WEEK',
  'first page of the leads': '/leads',
  'a late page of the leads': '/leads?page=250',
  'search by name': '/leads?q=rin',
  'search by Bangla name': `/leads?q=${encodeURIComponent('রিনা')}`,
  'search by phone': '/leads?q=01300009',
  'search without a match': '/leads?q=zzzz',
};
const TEAM_PATHS = { ...PATHS, 'numbers of the team': '/numbers' };

async function signIn(who: string): Promise<{ token: string }> {
  const response = await fetch(`${WEB}/api/auth/sign-in`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: `${who}@acme.test`, password }),
  });
  if (!response.ok) throw new Error(`Sign-in of ${who} answered ${response.status}`);
  return (await response.json()) as { token: string };
}

/** The time that 95 of 100 requests stay under, in milliseconds. */
async function timeOf(path: string, token: string, atOnce: number): Promise<number> {
  const times: number[] = [];
  const person = async () => {
    for (let sent = 0; sent < REQUESTS / atOnce; sent += 1) {
      const start = performance.now();
      const response = await fetch(`${WEB}/api${path}`, {
        headers: { authorization: `Bearer ${token}` },
      });
      await response.arrayBuffer();
      if (!response.ok) throw new Error(`${path} answered ${response.status}`);
      times.push(performance.now() - start);
    }
  };
  await Promise.all(Array.from({ length: atOnce }, person));
  times.sort((a, b) => a - b);
  return times[Math.ceil(times.length * 0.95) - 1]!;
}

/**
 * Opens the app in a new browser on slow 4G with a processor 4 times slower, and gives the time from
 * the start of the visit until the part is painted. The page takes the time itself, because
 * Playwright's own waiting would also run on the slow processor and add to it.
 */
async function firstPage(part: string, session: object | null): Promise<number> {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.addInitScript(
    ([kept, selector]) => {
      if (kept) sessionStorage.setItem('session', kept);
      const observer = new MutationObserver(() => {
        if (!document.querySelector(selector)) return;
        observer.disconnect();
        requestAnimationFrame(() => setTimeout(() => performance.mark('ready')));
      });
      observer.observe(document, { childList: true, subtree: true });
    },
    [session && JSON.stringify(session), part] as const,
  );
  // Someone who is signed in has opened this tab before, so the browser already has the code.
  if (session) await page.goto(WEB, { waitUntil: 'networkidle' });
  const tools = await page.context().newCDPSession(page);
  await tools.send('Network.enable');
  await tools.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 562.5,
    downloadThroughput: (1474.56 * 1024) / 8,
    uploadThroughput: (675 * 1024) / 8,
  });
  await tools.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.goto(WEB, { waitUntil: 'commit' });
  await new Promise((resolve) => setTimeout(resolve, 5000));
  const time = await page.evaluate(() => performance.getEntriesByName('ready')[0]?.startTime);
  await browser.close();
  if (time === undefined) throw new Error(`${part} was not shown within 5 seconds`);
  return time;
}

async function visits(part: string, session: object | null) {
  const times: number[] = [];
  for (let n = 0; n < 9; n += 1) times.push(Math.round(await firstPage(part, session)));
  times.sort((a, b) => a - b);
  return { middle: times[4], all: times.join(' ') };
}

const manager = await signIn('rahim');
const salesperson = await signIn('jamil');
console.log('95 of 100 requests answer within (ms):');
for (const [name, path] of Object.entries(TEAM_PATHS)) {
  const times = {
    'manager, 1 at once': Math.round(await timeOf(path, manager.token, 1)),
    'manager, 20 at once': Math.round(await timeOf(path, manager.token, 20)),
    ...(name in PATHS && {
      'salesperson, 1 at once': Math.round(await timeOf(path, salesperson.token, 1)),
    }),
  };
  console.log(name, times);
}
console.log('First page on slow 4G and a slow processor, 9 visits (ms):');
console.log('sign-in page', await visits('[data-testid=sign-in-submit]', null));
console.log('my calls, opened again', await visits('[data-testid=call-card]', salesperson));
