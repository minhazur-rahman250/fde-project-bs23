import AxeBuilder from '@axe-core/playwright';
import { expect, test as base, type Page } from '@playwright/test';
import { PASSWORD, TestServer } from './server.js';

export { expect };
export type { Page };
export type Who = 'Farida' | 'Rafiq' | 'Mitu';

export const PHONE_SCREEN = { width: 360, height: 740 };

interface Saved {
  id: string;
  version: number;
}
interface Product extends Saved {
  name: string;
}

/** What every test starts with: the users and price list, no deals, and Tuesday 1 Dec 2026, 10:00. */
class Shop {
  private readonly tokens = new Map<Who, string>();

  constructor(
    private readonly page: Page,
    private readonly server: TestServer,
  ) {}

  /** Sets the time of the API and the page. */
  async setTime(dhaka: string): Promise<void> {
    this.server.setTime(dhaka);
    // A session may be over by then.
    this.tokens.clear();
    await this.page.clock.setFixedTime(new Date(`${dhaka.replace(' ', 'T')}:00+06:00`));
  }

  open = (address = '/') => this.page.goto(this.server.webAddress + address);

  /** Fills in the sign-in page that is open. */
  async signInHere(who: Who): Promise<void> {
    await this.page.getByTestId('sign-in-email').fill(`${who.toLowerCase()}@acme.test`);
    await this.page.getByTestId('sign-in-password').fill(PASSWORD);
    await this.page.getByTestId('sign-in-submit').click();
  }

  async signIn(who: Who, address = '/'): Promise<void> {
    await this.open();
    await this.signInHere(who);
    await expect(this.page.getByTestId('layout-sign-out')).toBeVisible();
    if (address !== '/') await this.open(address);
  }

  /** Calls the API directly, as one of the users. */
  private async call<T>(who: Who, method: string, path: string, body?: object): Promise<T> {
    const token = this.tokens.get(who) ?? (await this.tokenOf(who));
    this.tokens.set(who, token);
    return this.request<T>(method, path, body, token);
  }

  private async tokenOf(who: Who): Promise<string> {
    const body = { email: `${who.toLowerCase()}@acme.test`, password: PASSWORD };
    return (await this.request<{ token: string }>('POST', '/auth/sign-in', body)).token;
  }

  private async request<T>(method: string, path: string, body?: object, token = ''): Promise<T> {
    const response = await fetch(this.server.apiAddress + path, {
      method,
      headers: {
        authorization: `Bearer ${token}`,
        ...(body && { 'content-type': 'application/json' }),
      },
      body: JSON.stringify(body),
    });
    const text = await response.text();
    if (!response.ok) throw new Error(`${method} ${path}: ${text}`);
    return (text ? JSON.parse(text) : undefined) as T;
  }

  /** Saves a deal and gives its address in the app. */
  async addDeal(who: Who, customer = 'Mr Hasan', note = 'A sofa set'): Promise<string> {
    const deal = { customer, phone: '01711000000', note, expectedAmount: 80_000 };
    return `/deals/${(await this.call<Saved>(who, 'POST', '/deals', deal)).id}`;
  }

  private async product(name: string): Promise<Product> {
    const { items } = await this.call<{ items: Product[] }>('Farida', 'GET', '/products');
    return items.find((product) => product.name === name)!;
  }

  async changeProduct(name: string, change: { price?: number; listed?: boolean }): Promise<void> {
    const { id, version } = await this.product(name);
    await this.call('Farida', 'PATCH', `/products/${id}`, { ...change, version });
  }

  /** Makes a quotation of products and their quantities. */
  async quote(who: Who, deal: string, products: Record<string, number>): Promise<Saved> {
    const lines: object[] = [];
    for (const [name, quantity] of Object.entries(products)) {
      lines.push({ productId: (await this.product(name)).id, quantity });
    }
    type Made = { deal: { quotations: Saved[] } };
    const made = await this.call<Made>(who, 'POST', `${deal}/quotations`, { lines });
    return made.deal.quotations[0]!;
  }

  send = (who: Who, { id, version }: Saved) =>
    this.call(who, 'POST', `/quotations/${id}/send`, { version });

  accept = (who: Who, { id }: Saved) => this.call(who, 'POST', `/quotations/${id}/accept`);

  reject = (who: Who, { id }: Saved) => this.call(who, 'POST', `/quotations/${id}/reject`);
}

export const test = base.extend<{ shop: Shop }, { server: TestServer }>({
  server: [
    async ({}, use, worker) => {
      const server = await TestServer.start(worker.parallelIndex);
      await use(server);
      await server.stop();
    },
    { scope: 'worker', timeout: 120_000 },
  ],
  shop: async ({ page, server }, use) => {
    await server.reset();
    const shop = new Shop(page, server);
    await shop.setTime('2026-12-01 10:00');
    await use(shop);
  },
});

/**
 * WCAG 2.2 A and AA, as far as a program can tell. The screen is made as high as the page, because
 * the scan takes a link that is just scrolled under the menu for one that is too small to press.
 */
export async function expectAccessible(page: Page): Promise<void> {
  const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
  const screen = page.viewportSize()!;
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.setViewportSize({ ...screen, height: Math.max(screen.height, height) });
  const { violations } = await new AxeBuilder({ page }).withTags(tags).analyze();
  await page.setViewportSize(screen);
  expect(violations.map(({ id, nodes }) => [id, ...nodes.map(({ html }) => html)])).toEqual([]);
}

export async function expectNoSidewaysScroll(page: Page): Promise<void> {
  const width = () => page.evaluate(() => document.documentElement.scrollWidth);
  expect(await width()).toBeLessThanOrEqual(page.viewportSize()!.width);
}

/** Presses Tab until the control has the keyboard. */
export async function tabTo(page: Page, testId: string): Promise<void> {
  for (let presses = 0; presses < 30; presses += 1) {
    const focused = await page.evaluate(() => document.activeElement?.getAttribute('data-testid'));
    if (focused === testId) return;
    await page.keyboard.press('Tab');
  }
  throw new Error(`Tab never reached ${testId}`);
}
