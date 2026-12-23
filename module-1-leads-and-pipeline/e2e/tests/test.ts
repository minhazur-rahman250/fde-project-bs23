import AxeBuilder from '@axe-core/playwright';
import { expect, test as base, type Page } from '@playwright/test';
import { PASSWORD, TestServer } from './server.js';

export { expect };
export type { Page };
export type Who = 'Farhana' | 'Karim' | 'Sumi';

interface Lead {
  id: string;
  version: number;
}
interface NewLead {
  salesperson?: Who;
  phone?: string;
  amount?: number;
  /** When it came in, in Dhaka. */
  on?: string;
}

/** What every test starts with: the three users, no leads, and Wednesday 9 Dec 2026, 10:00. */
class Shop {
  private phones = 0;

  constructor(
    private readonly page: Page,
    private readonly server: TestServer,
  ) {}

  /** Sets the time of the API and the page. */
  async setTime(dhaka: string): Promise<void> {
    this.server.setTime(dhaka);
    await this.page.clock.setFixedTime(new Date(`${dhaka.replace(' ', 'T')}:00+06:00`));
  }

  open = (address = '/') => this.page.goto(this.server.webAddress + address);

  /** Fills in the sign-in page that is open. */
  async signInHere(who: Who, password = PASSWORD): Promise<void> {
    await this.page.getByLabel('Email').fill(`${who.toLowerCase()}@acme.test`);
    await this.page.getByLabel('Password').fill(password);
    await this.page.getByRole('button', { name: 'Sign in' }).click();
  }

  async signIn(who: Who): Promise<void> {
    await this.open();
    await this.signInHere(who);
    await expect(this.page.getByRole('heading', { name: 'Leads', exact: true })).toBeVisible();
  }

  /** Signs in and opens a lead by its address inside the app. */
  async openLead(who: Who, lead: Lead): Promise<void> {
    await this.signIn(who);
    await this.open(`/leads/${lead.id}`);
    await expect(this.page.getByRole('heading', { name: 'History' })).toBeVisible();
  }

  /** Calls the API directly, as one of the users. */
  async send<T>(who: Who, method: string, path: string, body?: object): Promise<T> {
    const signedIn = await this.request<{ token: string }>('POST', '/auth/login', {
      email: `${who.toLowerCase()}@acme.test`,
      password: PASSWORD,
    });
    return this.request<T>(method, path, body, signedIn.token);
  }

  private async request<T>(method: string, path: string, body?: object, token = ''): Promise<T> {
    const response = await fetch(this.server.apiAddress + path, {
      method,
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      ...(body && { body: JSON.stringify(body) }),
    });
    if (!response.ok) throw new Error(`${method} ${path}: ${await response.text()}`);
    return (await response.json()) as T;
  }

  /** Saves a lead at a moment, and then goes back to the usual time. */
  async addLead(name: string, lead: NewLead = {}): Promise<Lead> {
    const { salesperson = 'Karim', amount = 50000, on = '2026-12-09 09:00' } = lead;
    this.phones += 1;
    const phone = lead.phone ?? `018${String(this.phones).padStart(8, '0')}`;
    await this.setTime(on);
    const body = { name, phone, source: 'FACEBOOK', note: 'Wedding stage', amount };
    const saved = await this.send<Lead>(salesperson, 'POST', '/leads', body);
    await this.setTime('2026-12-09 10:00');
    return saved;
  }

  move = (lead: Lead, body: object, who: Who = 'Karim') =>
    this.send<Lead>(who, 'POST', `/leads/${lead.id}/step`, body);
}

export const test = base.extend<{ shop: Shop }, { server: TestServer }>({
  server: [
    async ({}, use, worker) => {
      const server = await TestServer.start(worker.parallelIndex);
      await use(server);
      await server.stop();
    },
    // Creating the database happens once per group of tests, and is slow on a busy computer.
    { scope: 'worker', timeout: 120_000 },
  ],
  shop: async ({ page, server }, use) => {
    await server.reset();
    const written: string[] = [];
    page.on('console', (message) => written.push(message.text()));
    page.on('pageerror', (error) => written.push(error.message));
    const shop = new Shop(page, server);
    await shop.setTime('2026-12-09 10:00');
    await use(shop);
    // Browsers note every refused request themselves; the app must write nothing.
    expect(written.filter((text) => !text.startsWith('Failed to load resource'))).toEqual([]);
  },
});

export const PHONE_SCREEN = { width: 360, height: 740 };

export async function expectNoSidewaysScroll(page: Page): Promise<void> {
  const extra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(extra).toBe(0);
}

/** WCAG 2.2 A and AA, as far as a program can tell. */
export async function expectAccessible(page: Page): Promise<void> {
  const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
  const { violations } = await new AxeBuilder({ page }).withTags(tags).analyze();
  expect(violations.map(({ id, nodes }) => [id, ...nodes.map(({ html }) => html)])).toEqual([]);
}
