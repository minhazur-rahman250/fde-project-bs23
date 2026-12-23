import { readFile } from 'node:fs/promises';
import { Caller, expect, pickDates, signIn, tabTo, test } from './app.ts';

test.describe('applying', () => {
  test.beforeEach(async ({ page, team }) => {
    await signIn(page, team.employee.email);
  });

  test('AC-07.3 shows a new request in My requests', async ({ page }) => {
    await page.getByRole('link', { name: 'Apply', exact: true }).click();
    // My requests has a "Leave type" filter too, so wait until its page is gone.
    await expect(page.getByRole('heading', { name: 'Apply for leave' })).toBeVisible();
    await pickDates(page, '2027-01-07', '2027-01-11');
    await page.getByLabel('Reason').fill('বোনের বিয়ে');
    await page.getByRole('button', { name: 'Send request' }).click();
    await expect(page.getByText('Request sent.')).toBeVisible();
    const row = page.getByRole('row').filter({ hasText: '7 Jan 2027 to 11 Jan 2027' });
    await expect(row).toContainText('Pending');
  });

  test('AC-08.1 shows working days and days left when both dates are picked', async ({ page }) => {
    await page.goto('/apply');
    await pickDates(page, '2027-01-07', '2027-01-11');
    await expect(page.getByText('3 working days · 7 days left after this')).toBeVisible();
  });

  test('AC-08.2 shows no count until both dates are picked', async ({ page }) => {
    const previews: string[] = [];
    page.on('request', (sent) => {
      if (sent.url().includes('/preview')) previews.push(sent.url());
    });
    await page.goto('/apply');
    await pickDates(page, '2027-01-07', '');
    await expect(page.getByText('Thu 7 Jan 2027')).toBeVisible();
    await page.waitForTimeout(500);
    await expect(page.getByText(/working day|Counting/)).toHaveCount(0);
    expect(previews).toEqual([]);
  });

  test('AC-08.3 updates the preview when a date changes', async ({ page }) => {
    await page.goto('/apply');
    await pickDates(page, '2027-01-07', '2027-01-11');
    await expect(page.getByText('3 working days · 7 days left after this')).toBeVisible();
    await page.getByLabel('End date').fill('2027-01-12');
    await expect(page.getByText('4 working days · 6 days left after this')).toBeVisible();
    await expect(page.getByText('3 working days')).toHaveCount(0);
  });

  test('AC-09.1 rejects a request with no end date naming end_date', async ({ page }) => {
    await page.goto('/apply');
    await pickDates(page, '2027-01-07', '');
    await page.getByLabel('Reason').fill('Rest');
    const answer = page.waitForResponse('**/api/leave-requests');
    await page.getByRole('button', { name: 'Send request' }).click();
    const refused = await answer;
    expect(refused.status()).toBe(422);
    expect(await refused.text()).toContain('end_date');
    await expect(page.getByLabel('End date')).toHaveAccessibleDescription('Enter an end date.');
    await expect(page.getByLabel('Start date')).toHaveValue('2027-01-07');
    await expect(page.getByLabel('Reason')).toHaveValue('Rest');
  });

  test('AC-14.4 shows what to do when there are no requests', async ({ page }) => {
    await page.goto('/my-requests');
    await expect(page.getByText('No requests yet. Apply for leave.')).toBeVisible();
    await page.getByRole('link', { name: 'Apply for leave' }).click();
    await expect(page.getByRole('heading', { name: 'Apply for leave' })).toBeVisible();
  });
});

test('applies and cancels with the keyboard alone', async ({ page, team }) => {
  await signIn(page, team.employee.email);
  await page.goto('/apply');
  await page.getByLabel('Leave type').focus();
  await page.keyboard.press('c');
  await page.keyboard.press('Tab');
  // Day and month are the same, because their order depends on the computer.
  await page.keyboard.type('07072027');
  await page.getByLabel('End date').focus();
  await page.keyboard.type('07072027');
  await expect(page.getByText('1 working day ·')).toBeVisible();
  await page.getByLabel('Reason').focus();
  await page.keyboard.type('Rest');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Request sent.')).toBeVisible();

  await tabTo(page, /^Cancel request/);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'No' })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Request cancelled.')).toBeVisible();
  await expect(page.getByRole('row').filter({ hasText: '7 Jul 2027' })).toContainText('Cancelled');
});

test('downloads the letter of an approved request', async ({ page, request, team }) => {
  const { id } = await (
    await Caller.signIn(request, team.employee.email)
  ).apply('2027-01-07', '2027-01-11');
  await (await Caller.signIn(request, team.manager.email)).post(`/leave-requests/${id}/approve`);
  await signIn(page, team.employee.email);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: /^Download letter/ }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe(`leave-letter-${id}.pdf`);
  expect((await readFile(await file.path())).subarray(0, 5).toString()).toBe('%PDF-');
});
