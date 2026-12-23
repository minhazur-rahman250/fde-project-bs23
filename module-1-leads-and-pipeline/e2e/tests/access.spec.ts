import {
  expect,
  expectAccessible,
  expectNoSidewaysScroll,
  PHONE_SCREEN,
  test,
  type Page,
} from './test.js';

const DESKTOP_SCREEN = { width: 1280, height: 800 };

/** Checks what is open now at both sizes. */
async function check(page: Page) {
  for (const size of [DESKTOP_SCREEN, PHONE_SCREEN]) {
    await page.setViewportSize(size);
    await expectNoSidewaysScroll(page);
    await expectAccessible(page);
  }
}

test('signing in is accessible and fits a small screen', async ({ page, shop }) => {
  await shop.open();
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  await check(page);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByLabel('Email')).toHaveAttribute('aria-invalid', 'true');
  await check(page);
});

test('the leads page is accessible and fits a small screen', async ({ page, shop }) => {
  await shop.addLead('Rina', { on: '2026-12-02 10:00' });
  await shop.signIn('Farhana');
  await expect(page.getByTestId('lead-list-item')).toBeVisible();
  await page.getByTestId('step-totals-NEW').click();
  await check(page);
  await page.getByTestId('step-totals-WON').click();
  await expect(page.getByText('No leads match.')).toBeVisible();
  await check(page);
  await shop.open('/nothing-here');
  await expect(page.getByRole('heading', { name: 'This page was not found.' })).toBeVisible();
  await check(page);
});

test('the forms are accessible and fit a small screen', async ({ page, shop }) => {
  const rina = await shop.addLead('Rina');
  await shop.signIn('Farhana');
  await page.getByRole('link', { name: 'Add enquiry' }).click();
  await expect(page.getByRole('option', { name: 'Sumi' })).toBeAttached();
  await check(page);
  await page.getByRole('button', { name: 'Save lead' }).click();
  await expect(page.locator('.field-error')).toHaveCount(5);
  await check(page);
  await shop.open(`/leads/${rina.id}/edit`);
  await expect(page.getByLabel('Phone')).not.toHaveValue('');
  await check(page);
});

test('a lead is accessible and fits a small screen', async ({ page, shop }) => {
  const rina = await shop.addLead('Rina', { on: '2026-12-02 10:00' });
  await shop.openLead('Farhana', rina);
  await expect(page.getByLabel('Give this lead to')).toBeVisible();
  await check(page);
  await page.getByRole('button', { name: 'Lost' }).click();
  await page.getByRole('button', { name: 'Mark as Lost' }).click();
  await expect(page.locator('.field-error')).toHaveCount(1);
  await check(page);
  await page.getByRole('button', { name: 'Proposal sent' }).click();
  await page.getByRole('button', { name: 'Won' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await check(page);
  await page.getByRole('button', { name: 'Mark as Won' }).click();
  await expect(page.getByText('This lead is closed.')).toBeVisible();
  await check(page);
});
