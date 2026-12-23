import {
  expect,
  expectAccessible,
  expectNoSidewaysScroll,
  PHONE_SCREEN,
  test,
  type Page,
} from './test.js';

/** Presses Tab until the control has the keyboard. */
async function tabTo(page: Page, testId: string): Promise<void> {
  for (let presses = 0; presses < 30; presses += 1) {
    const focused = await page.evaluate(() => document.activeElement?.getAttribute('data-testid'));
    if (focused === testId) return;
    await page.keyboard.press('Tab');
  }
  throw new Error(`Tab never reached ${testId}`);
}

test.describe('on a phone', () => {
  test.use({ viewport: PHONE_SCREEN });

  test('saves a lead with the keyboard on a small screen', async ({ page, shop }) => {
    await shop.signIn('Sumi');
    await expect(page.getByRole('heading', { name: 'My calls' })).toBeVisible();
    for (const testId of ['menu-leads', 'leads-new']) {
      await tabTo(page, testId);
      await page.keyboard.press('Enter');
    }
    await expect(page.getByRole('heading', { name: 'New lead' })).toBeVisible();
    await expectNoSidewaysScroll(page);
    await expectAccessible(page);
    await tabTo(page, 'lead-form-name');
    await page.keyboard.type('The school');
    await page.keyboard.press('Tab');
    await page.keyboard.type('01711-000000');
    await page.keyboard.press('Tab');
    await page.keyboard.type('150 shirts');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: 'The school', exact: true })).toBeVisible();
    await expect(page.getByTestId('layout-notice')).toHaveText('The lead is saved.');
    await expectNoSidewaysScroll(page);
  });

  test('shows the leads on a small screen', async ({ page, shop }) => {
    const long = 'আদর্শ ক্রিকেট ক্লাব ও ব্যায়ামাগার, ধানমন্ডি শাখা, ঢাকা';
    for (let count = 1; count <= 24; count += 1) await shop.addLead('Jamil', `Lead ${count}`);
    await shop.addLead('Jamil', long);
    await shop.signIn('Jamil', '/leads');
    await expect(page.getByTestId('lead-row')).toHaveCount(20);
    await expect(page.getByText('Page 1 of 2')).toBeVisible();
    await expectNoSidewaysScroll(page);
    await expectAccessible(page);
  });
});

test('hands over a lead on the screen', { tag: '@main' }, async ({ page, shop }) => {
  const lead = await shop.addLead();
  await shop.signIn('Rahim', lead);
  await page.getByRole('button', { name: 'Hand over' }).click();
  await page.getByLabel('Give to').selectOption('Jamil');
  await page.getByRole('button', { name: 'Give the lead' }).click();
  await expect(page.getByTestId('lead-salesperson')).toHaveText('Jamil');
  await expect(page.getByRole('region', { name: 'History' })).toContainText(
    'Rahim gave the school to Jamil, 10 Dec, 10:00',
  );
});

test('shows the clashing calls on the screen', async ({ page, shop }) => {
  const lead = await shop.addLead();
  const club = await shop.addLead('Jamil', 'Green Club');
  await shop.addCall('Sumi', lead, '2026-12-13 11:00');
  await shop.addCall('Jamil', club, '2026-12-13 11:00');
  await shop.signIn('Rahim', lead);
  await page.getByTestId('lead-hand-over').click();
  await page.getByLabel('Give to').selectOption('Jamil');
  await page.getByTestId('hand-over-submit').click();
  await expect(page.getByTestId('clash-list')).toHaveText('Green Club, Sun 13 Dec, 11:00');
  await expectAccessible(page);
  await page.getByTestId('dialog-cancel').click();
  await expect(page.getByTestId('lead-salesperson')).toHaveText('Sumi');
});

test('tells a hand-over in words and Dhaka time', async ({ page, shop }) => {
  const lead = await shop.addLead();
  await shop.setTime('2026-12-12 09:05');
  await shop.giveTo('Jamil', lead);
  await shop.signIn('Jamil', lead);
  await expect(page.getByText('Rahim gave the school to Jamil, 12 Dec, 09:05')).toBeVisible();
});

test('shows the manager no call actions', async ({ page, shop }) => {
  const lead = await shop.addLead();
  await shop.addCall('Sumi', lead, '2026-12-13 11:00');
  await shop.signIn('Rahim', lead);
  const calls = page.getByRole('region', { name: 'Calls and meetings' });
  await expect(calls.getByTestId('call-card')).toContainText('About sizes');
  await expect(calls.getByRole('button')).toHaveCount(0);
});
