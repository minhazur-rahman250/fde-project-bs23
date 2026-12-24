import { expect, expectAccessible, expectNoSidewaysScroll, PHONE_SCREEN, test } from './test.js';

test('makes a quotation on the screen', { tag: '@main' }, async ({ page, shop }) => {
  await shop.signIn('Rafiq', await shop.addDeal('Rafiq'));
  await page.getByRole('link', { name: 'Make a quotation' }).click();
  await page.getByRole('button', { name: 'Add: Sofa', exact: true }).click();
  await page.getByRole('button', { name: 'Add: Cushion' }).click();
  await expect(page.getByLabel('Quantity: Cushion')).toBeFocused();
  await page.keyboard.type('2');
  await expect(page.getByTestId('quotation-total')).toHaveText('৳ 63,000');
  await expectAccessible(page);
  await page.getByTestId('quotation-form-submit').click();
  const version = page.getByTestId('version-card');
  await expect(version).toContainText('৳ 63,000');
  await expect(version).toContainText('Draft');
  await expectAccessible(page);
});

test('sends a quotation on the screen', async ({ page, shop }) => {
  const deal = await shop.addDeal('Rafiq');
  await shop.quote('Rafiq', deal, { Sofa: 1, Cushion: 2 });
  await shop.signIn('Rafiq', deal);
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.getByTestId('version-card')).toContainText('Sent Tue 1 Dec');
  await expect(page.getByTestId('version-last-day')).toHaveText('Can be accepted until Wed 16 Dec');
  await expect(page.getByTestId('deal-stage')).toHaveText('Quoted');
});

test("shows every version of a deal's quotations", async ({ page, shop }) => {
  const deal = await shop.addDeal('Rafiq');
  const first = await shop.quote('Rafiq', deal, { Sofa: 1, Cushion: 4 });
  await shop.send('Rafiq', first);
  await shop.reject('Rafiq', first);
  await shop.setTime('2026-12-02 10:00');
  await shop.send('Rafiq', await shop.quote('Rafiq', deal, { Sofa: 1, Cushion: 2 }));
  await shop.signIn('Rafiq', deal);
  const [second, earlier] = [0, 1].map((place) => page.getByTestId('version-card').nth(place));
  for (const text of ['Version 2', 'Sent', '৳ 63,000', 'Sent Wed 2 Dec', 'until Thu 17 Dec']) {
    await expect(second!).toContainText(text);
  }
  for (const text of [
    'Version 1',
    'Rejected',
    '৳ 66,000',
    'Sent Tue 1 Dec',
    'Rejected Tue 1 Dec',
  ]) {
    await expect(earlier!).toContainText(text);
  }
  await expectAccessible(page);
});

test('shows what is different in a new version', async ({ page, shop }) => {
  const deal = await shop.addDeal('Rafiq');
  await shop.send('Rafiq', await shop.quote('Rafiq', deal, { Sofa: 1, Cushion: 2 }));
  await shop.changeProduct('Sofa', { price: 65_000 });
  await shop.changeProduct('Cushion', { listed: false });
  await shop.signIn('Rafiq', deal);
  await page.getByRole('button', { name: 'New version' }).click();
  await expect(page.getByText('Was ৳ 60,000 in the earlier version')).toBeVisible();
  await expect(page.getByText('off the price list: Cushion')).toBeVisible();
  await expect(page.getByTestId('quotation-total')).toHaveText('৳ 65,000');
  await expectAccessible(page);
});

test('approves a large quotation on the screen', async ({ page, shop }) => {
  const deal = await shop.addDeal('Rafiq', 'Green Valley Office');
  await shop.quote('Rafiq', deal, { 'Dining set': 1 });
  await shop.signIn('Rafiq', deal);
  await expect(page.getByRole('button', { name: 'Send', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Ask for approval' }).click();
  await expect(page.getByTestId('version-card')).toContainText('Waiting for approval');
  await page.getByTestId('layout-sign-out').click();
  await shop.signInHere('Farida');
  await page.getByTestId('waiting-row').getByRole('link').click();
  await expect(page.getByTestId('version-send-back')).toBeVisible();
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Approve' }).click();
  await expect(page.getByTestId('version-card')).toContainText('Approved by Farida, 1 Dec, 10:00');
  await page.getByTestId('menu-theMonth').click();
  await expect(page.getByText('Nothing is waiting for you.')).toBeVisible();
  await page.getByTestId('layout-sign-out').click();
  await shop.signInHere('Rafiq');
  await page.getByRole('link', { name: 'Green Valley Office', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Send', exact: true })).toBeVisible();
});

test('shows the director no selling actions', async ({ page, shop }) => {
  const deal = await shop.addDeal('Rafiq');
  const first = await shop.quote('Rafiq', deal, { Sofa: 1 });
  await shop.send('Rafiq', first);
  await shop.reject('Rafiq', first);
  await shop.send('Rafiq', await shop.quote('Rafiq', deal, { Sofa: 1 }));
  await shop.signIn('Farida', deal);
  await expect(page.getByTestId('version-card')).toHaveCount(2);
  await expect(page.getByRole('main').getByRole('button')).toHaveCount(0);
  await expect(page.getByTestId('deal-edit')).toHaveCount(0);
  await expect(page.getByTestId('version-change')).toHaveCount(0);
});

test.describe('on a phone', () => {
  test.use({ viewport: PHONE_SCREEN });

  test('accepts a quotation on the screen', { tag: '@main' }, async ({ page, shop }) => {
    const deal = await shop.addDeal('Rafiq');
    await shop.send('Rafiq', await shop.quote('Rafiq', deal, { Sofa: 1, Cushion: 4 }));
    await shop.send('Rafiq', await shop.quote('Rafiq', deal, { Sofa: 1, Cushion: 2 }));
    await shop.signIn('Rafiq', deal);
    await page.getByRole('button', { name: 'Customer accepted' }).click();
    await expect(page.getByRole('dialog')).toContainText('accept version 2 for ৳ 63,000?');
    await expectAccessible(page);
    await page.getByRole('button', { name: 'Yes, accepted' }).click();
    await expect(page.getByTestId('deal-stage')).toHaveText('Won');
    await expect(page.getByTestId('deal-outcome')).toHaveText('Won on Tue 1 Dec for ৳ 63,000');
    await expect(page.getByTestId('version-card').first()).toContainText('Accepted');
    await expect(page.getByTestId('version-card').last()).toContainText('Rejected');
    await expectNoSidewaysScroll(page);
    await expectAccessible(page);
  });
});
