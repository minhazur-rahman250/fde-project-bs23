import { expect, expectAccessible, test } from './test.js';

test('shows the manager the numbers first', { tag: '@main' }, async ({ page, shop }) => {
  const lead = await shop.addLead();
  await shop.addCall('Sumi', lead, '2026-12-10 12:00', 'Late one');
  await shop.finish('Sumi', await shop.addCall('Sumi', lead, '2026-12-10 13:00'));
  await shop.setTime('2026-12-11 09:00');
  await shop.signIn('Rahim');
  const row = page.getByTestId('team-row').filter({ hasText: 'Sumi' });
  await expect(row.getByRole('link')).toHaveText(['1', '1']);
  await expectAccessible(page);
  await page.getByRole('link', { name: 'Overdue: 1. Sumi' }).click();
  await expect(page.getByTestId('call-card')).toContainText('Late one');
  await expect(page.getByLabel('Salesperson')).toHaveValue(/.+/);
  await expectAccessible(page);
});

test('adds and deactivates a salesperson on the screen', async ({ page, shop }) => {
  await shop.signIn('Rahim', '/salespeople');
  await page.getByTestId('salespeople-add').click();
  await page.getByLabel('Name').fill('Tania');
  await page.getByLabel('Email').fill('tania@acme.test');
  await page.getByLabel('First password').fill('Cotton&Thread7');
  await expectAccessible(page);
  await page.getByTestId('salesperson-form-submit').click();
  const tania = page.getByTestId('salesperson-row').filter({ hasText: 'Tania' });
  await expect(tania.getByText('Active', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Deactivate: Tania' }).click();
  await page.getByTestId('deactivate-submit').click();
  await expect(tania.getByText('Inactive', { exact: true })).toBeVisible();
  await expectAccessible(page);
});
