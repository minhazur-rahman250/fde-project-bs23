import { expect, test } from './test.js';

test('signs in and out', { tag: '@main' }, async ({ page, shop }) => {
  const rina = await shop.addLead('Rina');
  await shop.open();
  await shop.signInHere('Karim', 'wrong-password');
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByLabel('Email')).toHaveValue('karim@acme.test');
  await shop.signInHere('Karim');
  await page.getByRole('link', { name: 'Rina' }).click();
  await expect(page.getByRole('heading', { name: 'Rina' })).toBeVisible();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  await shop.open(`/leads/${rina.id}`);
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
});

test('keeps typed values when the sign-in ends', async ({ page, shop }) => {
  await shop.signIn('Karim');
  await page.getByRole('link', { name: 'Add enquiry' }).click();
  await page.getByLabel("Customer's name").fill('Rina');
  await page.getByLabel('Phone').fill('01711000000');
  await shop.setTime('2026-12-19 10:00');
  await page.getByRole('button', { name: 'Save lead' }).click();
  await expect(page.getByText('Your sign-in has ended. Sign in again.')).toBeVisible();
  await shop.signInHere('Karim');
  await expect(page.getByRole('heading', { name: 'New lead' })).toBeVisible();
  await expect(page.getByLabel("Customer's name")).toHaveValue('Rina');
  await expect(page.getByLabel('Phone')).toHaveValue('01711000000');
});

test('moves the keyboard to a new page before anyone can type', async ({ page, shop }) => {
  await page.addInitScript(() => {
    new MutationObserver((_, observer) => {
      if (!document.querySelector('input[type=password]')) return;
      observer.disconnect();
      document.documentElement.dataset.keyboardAt = document.activeElement?.tagName;
    }).observe(document, { childList: true, subtree: true });
  });
  await shop.open('/sign-in');
  await expect(page.locator('html')).toHaveAttribute('data-keyboard-at', 'H1');
});
