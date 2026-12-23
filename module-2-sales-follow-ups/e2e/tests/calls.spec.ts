import { expect, expectAccessible, expectNoSidewaysScroll, PHONE_SCREEN, test } from './test.js';

test('plans a call on the screen', { tag: '@main' }, async ({ page, shop }) => {
  const lead = await shop.addLead();
  await shop.signIn('Sumi', lead);
  await page.getByRole('button', { name: 'Plan a call' }).click();
  await page.getByLabel('Date').fill('2026-12-13');
  await page.getByLabel('Time', { exact: true }).fill('11:00');
  await page.getByLabel('What is it about?').fill('About sizes');
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Plan', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByTestId('layout-notice')).toHaveText('The call is planned.');
  await expect(page.getByTestId('call-card')).toContainText('Sun 13 Dec, 11:00');
  await page.getByRole('link', { name: 'My calls' }).click();
  await expect(page.getByTestId('calls-tab-UPCOMING')).toHaveText('1 Upcoming');
  await expect(page.getByTestId('call-card')).toContainText('the school');
});

test('marks a call Done on the screen', { tag: '@main' }, async ({ page, shop }) => {
  const lead = await shop.addLead();
  await shop.addCall('Sumi', lead, '2026-12-10 12:00');
  await shop.signIn('Sumi');
  await expect(page.getByTestId('calls-tab-TODAY')).toHaveText('1 Today');
  await page.getByTestId('call-card-done').click();
  await page.getByLabel('What happened?').fill('They want 100 M and 50 L');
  await page.getByRole('button', { name: 'Mark as done' }).click();
  await expect(page.getByTestId('call-card')).toHaveCount(0);
  await expect(page.getByTestId('calls-tab-TODAY')).toHaveText('0 Today');
  await expect(page.getByTestId('calls-tab-DONE_THIS_WEEK')).toHaveText('1 Done this week');
});

test('shows a finished call without actions', async ({ page, shop }) => {
  const lead = await shop.addLead();
  await shop.finish('Sumi', await shop.addCall('Sumi', lead, '2026-12-13 11:00'));
  await shop.signIn('Sumi', lead);
  const card = page.getByTestId('call-card');
  await expect(card).toContainText('They want 100 M and 50 L');
  await expect(card.getByRole('button')).toHaveCount(0);
  await expectAccessible(page);
});

test('moves a call on the screen', async ({ page, shop }) => {
  const lead = await shop.addLead();
  await shop.addCall('Sumi', lead, '2026-12-13 11:00');
  await shop.signIn('Sumi', lead);
  const move = page.getByTestId('call-card-move');
  await move.click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(move).toBeFocused();
  await move.click();
  await page.getByLabel('Date').fill('2026-12-15');
  await page.getByLabel('Time', { exact: true }).fill('15:00');
  await page.getByLabel('Why is it moved?').fill('The school asked');
  await page.getByTestId('move-form-submit').click();
  await expect(page.getByTestId('call-card')).toContainText('Tue 15 Dec, 15:00');
  await expect(page.getByRole('region', { name: 'History' })).toContainText(
    'To Tue 15 Dec, 15:00, moved from Sun 13 Dec, 11:00',
  );
});

test.describe('on a phone', () => {
  test.use({ viewport: PHONE_SCREEN });

  test('shows my calls first on a small screen', async ({ page, shop }) => {
    const lead = await shop.addLead();
    await shop.addCall('Sumi', lead, '2026-12-10 12:00', 'Overdue one');
    await shop.addCall('Sumi', lead, '2026-12-11 12:00', 'Today one');
    await shop.addCall('Sumi', lead, '2026-12-12 12:00', 'Upcoming one');
    await shop.setTime('2026-12-11 09:00');
    await shop.signIn('Sumi');
    await expect(page.getByRole('heading', { name: 'My calls' })).toBeVisible();
    for (const [list, count] of [
      ['OVERDUE', '1 Overdue'],
      ['TODAY', '1 Today'],
      ['UPCOMING', '1 Upcoming'],
    ] as const) {
      await expect(page.getByTestId(`calls-tab-${list}`)).toHaveText(count);
    }
    await expect(page.getByTestId('call-card')).toContainText('Overdue one');
    await expect(page.getByTestId('call-card')).toBeInViewport();
    await expectNoSidewaysScroll(page);
    await expectAccessible(page);
    await page.getByTestId('call-card-move').click();
    await expectNoSidewaysScroll(page);
    // Every control of the form is inside the dialog.
    const dialog = (await page.getByRole('dialog').boundingBox())!;
    for (const name of ['date', 'time', 'reason', 'submit']) {
      const box = (await page.getByTestId(`move-form-${name}`).boundingBox())!;
      expect(box.x + box.width).toBeLessThan(dialog.x + dialog.width);
    }
  });
});

test('tells a user with no calls what to do', async ({ page, shop }) => {
  await shop.signIn('Jamil');
  await expect(page.getByText('You have no calls yet.')).toBeVisible();
  await page.getByRole('link', { name: 'Go to my leads' }).click();
  await expect(page.getByRole('heading', { name: 'Leads' })).toBeVisible();
});
