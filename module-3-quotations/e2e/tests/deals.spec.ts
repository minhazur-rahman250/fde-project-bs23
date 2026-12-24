import {
  expect,
  expectAccessible,
  expectNoSidewaysScroll,
  PHONE_SCREEN,
  tabTo,
  test,
} from './test.js';

test.describe('on a phone', () => {
  test.use({ viewport: PHONE_SCREEN });

  test('saves a deal on the screen', async ({ page, shop }) => {
    await shop.signIn('Rafiq');
    await expect(page.getByRole('heading', { name: 'My deals' })).toBeVisible();
    // With the keyboard alone.
    await tabTo(page, 'deals-new');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: 'New deal' })).toBeVisible();
    await expectNoSidewaysScroll(page);
    await expectAccessible(page);
    await tabTo(page, 'deal-form-customer');
    for (const text of ['Mr Hasan', '01711-000000', 'A sofa set', '৮০,০০০']) {
      await page.keyboard.type(text);
      await page.keyboard.press('Tab');
    }
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: 'Mr Hasan', exact: true })).toBeVisible();
    await expect(page.getByTestId('deal-expected')).toHaveText('৳ 80,000');
    await expect(page.getByTestId('layout-notice')).toHaveText('The deal is saved.');
    await expectNoSidewaysScroll(page);
    await expectAccessible(page);
  });

  test('shows the deals on a small screen', async ({ page, shop }) => {
    const long = 'আদর্শ আসবাবপত্র ও গৃহসজ্জা প্রতিষ্ঠান, ধানমন্ডি শাখা, ঢাকা';
    for (let count = 1; count <= 24; count += 1) await shop.addDeal('Mitu', `Customer ${count}`);
    const deal = await shop.addDeal('Mitu', long);
    await shop.quote('Mitu', deal, { 'Dining set': 9999 });
    await shop.signIn('Mitu');
    await expect(page.getByTestId('deal-row')).toHaveCount(20);
    await expect(page.getByText('Page 1 of 2')).toBeVisible();
    await expectNoSidewaysScroll(page);
    await expectAccessible(page);
    await shop.open(`${deal}/quotation`);
    await expect(page.getByTestId('quotation-total')).toHaveText('৳ 1,19,98,80,000');
    await expectNoSidewaysScroll(page);
  });
});

test('marks a deal Lost on the screen', async ({ page, shop }) => {
  const deal = await shop.addDeal('Rafiq');
  await shop.send('Rafiq', await shop.quote('Rafiq', deal, { Sofa: 1 }));
  await shop.signIn('Rafiq', deal);
  await page.getByRole('button', { name: 'Mark as Lost' }).click();
  await expectAccessible(page);
  await page.getByLabel('Why is it lost?').fill('Bought elsewhere');
  await page.getByTestId('lose-submit').click();
  await expect(page.getByTestId('deal-stage')).toHaveText('Lost');
  await expect(page.getByTestId('deal-outcome')).toContainText('Bought elsewhere');
  await expect(page.getByTestId('version-card')).toContainText('Cancelled');
  const buttons = page.getByRole('main').getByRole('button');
  await expect(buttons).toHaveCount(0);
  await expect(page.getByTestId('deal-edit')).toHaveCount(0);
});

test('shows the director the month first', { tag: '@main' }, async ({ page, shop }) => {
  for (const [who, customer] of [
    ['Rafiq', 'Mr Hasan'],
    ['Mitu', 'Tania Rahman'],
  ] as const) {
    const quotation = await shop.quote(who, await shop.addDeal(who, customer), { Sofa: 1 });
    await shop.send(who, quotation);
    await shop.accept(who, quotation);
  }
  await shop.signIn('Farida');
  await expect(page.getByRole('heading', { name: 'Sold in Dec 2026' })).toBeVisible();
  await expect(page.getByTestId('month-won')).toContainText('2');
  await expect(page.getByTestId('month-total')).toContainText('৳ 1,20,000');
  await expect(page.getByTestId('month-accepted')).toContainText('2 of 2');
  await expectAccessible(page);
  await page.getByRole('link', { name: 'See these deals' }).click();
  await expect(page.getByTestId('deals-month')).toContainText('Won in Dec 2026');
  await expect(page.getByTestId('deal-row')).toHaveCount(2);
  await expectAccessible(page);
});

test('changes a price on the screen', async ({ page, shop }) => {
  await shop.signIn('Farida', '/products');
  await page.getByRole('button', { name: 'Change: Sofa' }).click();
  await expectAccessible(page);
  await page.getByLabel('Price', { exact: true }).fill('65,000');
  await page.getByTestId('product-form-submit').click();
  const sofa = page
    .getByTestId('product-row')
    .filter({ has: page.getByText('Sofa', { exact: true }) });
  await expect(sofa).toContainText('৳ 65,000');
  await expectAccessible(page);
});
