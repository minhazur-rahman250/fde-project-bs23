import {
  Caller,
  expect,
  expectGoodPage,
  expectNoSidewaysScroll,
  signIn,
  test,
  type Team,
} from './app.ts';
import type { Page } from '@playwright/test';

interface Visit {
  path: string;
  title: string;
  /** Brings the page to the state to check. */
  open?: (page: Page) => Promise<void>;
}

const press = (name: string | RegExp) => (page: Page) =>
  page.getByRole('button', { name }).first().click();

const visits: Record<string, (team: Team, requestId: number) => { email: string; list: Visit[] }> =
  {
    'the employee': (team, id) => ({
      email: team.employee.email,
      list: [
        {
          path: '/apply',
          title: 'Apply for leave',
          open: async (page) => {
            await press('Send request')(page);
            await expect(page.getByText('Enter an end date.')).toBeVisible();
          },
        },
        { path: '/my-requests', title: 'My requests', open: press(/^Cancel request/) },
        { path: '/my-requests?status=rejected', title: 'My requests' },
        { path: `/requests/${id}`, title: 'Leave request' },
        { path: '/my-balances', title: 'My balances' },
        { path: '/employees', title: 'You are not allowed to see this page.' },
        { path: '/nowhere', title: 'Page not found.' },
      ],
    }),
    'the line manager': (team) => ({
      email: team.manager.email,
      list: [
        {
          path: '/approvals',
          title: 'Approvals',
          open: async (page) => {
            await press(/^Show balance/)(page);
            await expect(page.getByRole('table')).toBeVisible();
            await press(/^Reject/)(page);
            await expect(page.getByLabel('Comment')).toHaveAttribute('aria-invalid', 'true');
          },
        },
        { path: '/approvals?view=all', title: 'Approvals' },
        { path: '/my-requests', title: 'My requests' },
      ],
    }),
    'the HR officer': (team) => ({
      email: 'nasrin@acme.test',
      list: [
        { path: '/approvals', title: 'Approvals' },
        { path: '/all-requests', title: 'All requests' },
        { path: '/employees', title: 'Employees', open: press('Add an employee') },
        { path: `/employees/${team.employee.id}/balances`, title: 'Employee balances' },
        { path: '/teams', title: 'Teams', open: press('Add a team') },
        { path: '/leave-types', title: 'Leave types' },
      ],
    }),
  };

for (const [who, plan] of Object.entries(visits)) {
  test(`every page of ${who} is accessible, fits the screen and stays usable at 200% text`, async ({
    page,
    request,
    team,
  }) => {
    test.setTimeout(90_000);
    const employee = await Caller.signIn(request, team.employee.email);
    const { id } = await employee.apply('2027-01-07', '2027-01-11');
    const { email, list } = plan(team, id);
    await signIn(page, email);
    for (const { path, title, open } of list) {
      await test.step(path, async () => {
        await page.goto(path);
        await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
        await open?.(page);
        await expectGoodPage(page, title);
        await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
        await expectNoSidewaysScroll(page);
      });
    }
  });
}

test('sign in is accessible, also after a wrong password', async ({ page }) => {
  await page.goto('/');
  await expectGoodPage(page, 'Sign in');
  await page.getByLabel('Email').fill('nobody@acme.test');
  await page.getByLabel('Password').fill('wrong password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText('Email or password is wrong.')).toBeVisible();
  await expectGoodPage(page, 'Sign in');
});
