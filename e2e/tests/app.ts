import AxeBuilder from '@axe-core/playwright';
import { expect, test as base, type APIRequestContext, type Page } from '@playwright/test';

export const PASSWORD = process.env.E2E_PASSWORD!;
export const SHIRIN = 'শিরিন আক্তার';

export interface Person {
  id: number;
  name: string;
  email: string;
}

/** Calls the API as one person, to prepare what a test starts from. */
export class Caller {
  private constructor(
    private readonly request: APIRequestContext,
    private readonly headers: Record<string, string>,
  ) {}

  static async signIn(request: APIRequestContext, email: string): Promise<Caller> {
    const answer = await request.post('/api/auth/login', { data: { email, password: PASSWORD } });
    expect(answer.status()).toBe(200);
    const { token } = (await answer.json()) as { token: string };
    return new Caller(request, { authorization: `Bearer ${token}` });
  }

  async post<T>(path: string, data: object = {}): Promise<T> {
    const answer = await this.request.post(`/api${path}`, { headers: this.headers, data });
    expect(answer.ok(), `${path}: ${await answer.text()}`).toBe(true);
    return (await answer.json()) as T;
  }

  apply(start_date: string, end_date: string): Promise<{ id: number }> {
    return this.post('/leave-requests', {
      leave_type_id: 1,
      start_date,
      end_date,
      reason: 'বোনের বিয়ে',
    });
  }
}

export interface Team {
  manager: Person;
  employee: Person;
  hr: Caller;
}

let made = 0;

/** Every test gets a team of its own, so no test sees what another one saved. */
export const test = base.extend<{ team: Team }>({
  team: async ({ request }, use, info) => {
    const key = `${info.project.name}-${info.workerIndex}-${++made}`;
    const hr = await Caller.signIn(request, 'nasrin@acme.test');
    const add = (name: string, role: string, team_id: number) => {
      const email = `${role.replace('_', '.')}.${key}@acme.test`;
      return hr.post<Person>('/employees', { name, email, password: PASSWORD, role, team_id });
    };
    // A new line manager joins an existing team first (ADM-5).
    const manager = await add('Kamal Hossain', 'line_manager', 1);
    const team = await hr.post<{ id: number }>('/teams', {
      name: `Line ${key}`,
      manager_user_id: manager.id,
    });
    await use({ manager, employee: await add(SHIRIN, 'employee', team.id), hr });
  },
});

export { expect };

export async function signIn(page: Page, email: string): Promise<void> {
  await page.goto('/');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
}

export async function pickDates(page: Page, start: string, end: string): Promise<void> {
  await page.getByLabel('Leave type').selectOption('Casual');
  await page.getByLabel('Start date').fill(start);
  if (end) await page.getByLabel('End date').fill(end);
}

/** Moves with Tab only, until the wanted control has the focus. */
export async function tabTo(page: Page, name: string | RegExp): Promise<void> {
  const wanted = page.getByRole('button', { name });
  await expect(wanted).toBeVisible();
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press('Tab');
    if (await wanted.evaluate((element) => element === document.activeElement)) return;
  }
  throw new Error(`Tab never reached ${String(name)}`);
}

/** No accessibility fault, contrast included, and no sideways scrolling. */
export async function expectGoodPage(page: Page, title: string): Promise<void> {
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
  await expect(page.getByText('Loading')).toHaveCount(0);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`)).toEqual([]);
  await expectNoSidewaysScroll(page);
}

export async function expectNoSidewaysScroll(page: Page): Promise<void> {
  const extra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(extra, 'pixels wider than the screen').toBeLessThanOrEqual(0);
}
