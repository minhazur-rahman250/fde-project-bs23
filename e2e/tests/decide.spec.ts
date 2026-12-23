import { Caller, expect, SHIRIN, signIn, tabTo, test } from './app.ts';

test('AC-15.3 shows what to do when nothing is pending', async ({ page, team }) => {
  await signIn(page, team.manager.email);
  await expect(page.getByRole('heading', { name: 'Approvals' })).toBeVisible();
  await expect(page.getByText('No requests are waiting for you.')).toBeVisible();
});

test('AC-16.3 approves in one step with the keyboard', async ({ page, request, team }) => {
  const employee = await Caller.signIn(request, team.employee.email);
  await employee.apply('2027-01-07', '2027-01-11');
  await signIn(page, team.manager.email);
  await expect(page.getByLabel('Comment')).toBeVisible();
  await tabTo(page, `Approve ${SHIRIN}, 7 Jan 2027 to 11 Jan 2027`);
  await page.keyboard.press('Enter');
  await expect(page.getByText(`Approved: ${SHIRIN}, 7 Jan 2027 to 11 Jan 2027.`)).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: SHIRIN })).toHaveCount(0);
  await expect(page).toHaveURL(/\/approvals$/);
});

test('rejects only with a comment, which the employee can read', async ({
  page,
  request,
  team,
}) => {
  await (await Caller.signIn(request, team.employee.email)).apply('2027-01-07', '2027-01-11');
  await signIn(page, team.manager.email);
  await page.getByRole('button', { name: /^Show balance/ }).click();
  await expect(page.getByText('Days in 2027')).toBeVisible();
  await page.getByRole('button', { name: /^Reject/ }).click();
  await expect(page.getByLabel('Comment')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByLabel('Comment')).toBeFocused();
  await page.getByLabel('Comment').fill('Busy week');
  await page.getByRole('button', { name: /^Reject/ }).click();
  await expect(page.getByText(`Rejected: ${SHIRIN}`)).toBeVisible();

  await page.getByRole('button', { name: 'Sign out' }).click();
  await signIn(page, team.employee.email);
  await expect(page.getByText('Kamal Hossain: Busy week')).toBeVisible();
});

test('AC-27.3 shows a clear message when a search finds no one', async ({ page }) => {
  await signIn(page, 'nasrin@acme.test');
  await page.getByRole('link', { name: 'Employees' }).click();
  // By keyboard: type and press Enter.
  await page.getByLabel('Employee name').focus();
  await page.keyboard.type('zzz');
  await page.keyboard.press('Enter');
  await expect(page.getByText('No employees match zzz.')).toBeVisible();
  await expect(page).toHaveURL(/\/employees$/);
});
