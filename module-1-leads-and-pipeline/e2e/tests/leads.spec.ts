import { expect, expectNoSidewaysScroll, PHONE_SCREEN, test } from './test.js';

test('tells a user with no leads what to do', async ({ page, shop }) => {
  await shop.addLead('Rina');
  await shop.signIn('Sumi');
  await expect(page.getByText('No leads yet. Add your first enquiry.')).toBeVisible();
  await page.getByRole('link', { name: 'Add your first enquiry.' }).click();
  await expect(page.getByRole('heading', { name: 'New lead' })).toBeVisible();
});

test('shows the lead list on a small screen', { tag: '@main' }, async ({ page, shop }) => {
  await page.setViewportSize(PHONE_SCREEN);
  for (let n = 1; n <= 24; n += 1) await shop.addLead(`Customer ${n}`, { salesperson: 'Sumi' });
  const name = 'Nasrinakterchowdhury'.repeat(5);
  await shop.addLead(name, { salesperson: 'Sumi', amount: 999_999_999, on: '2026-12-09 09:30' });
  await shop.signIn('Sumi');
  const leads = page.getByTestId('lead-list-item');
  await expect(leads).toHaveCount(20);
  await expect(leads.first()).toContainText(name);
  await expect(leads.first()).toContainText('৳ 99,99,99,999');
  await expectNoSidewaysScroll(page);
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(leads).toHaveCount(5);
  await expectNoSidewaysScroll(page);
});

test('shows the date and the word Waiting on a lead', async ({ page, shop }) => {
  await shop.addLead('Rina', { on: '2026-12-02 10:00' });
  await shop.signIn('Karim');
  const lead = page.getByTestId('lead-list-item');
  await expect(lead).toContainText('2 Dec 2026');
  await expect(lead.getByText('Waiting', { exact: true })).toBeVisible();
});

test('shows the owner the step numbers first', async ({ page, shop }) => {
  await shop.addLead('Rina');
  for (const [name, amount] of [
    ['Nasrin', 50000],
    ['Tania', 60000],
    ['Mitu', 30000],
  ] as const) {
    const lead = await shop.addLead(name, { amount, salesperson: 'Sumi' });
    await shop.move(lead, { step: 'PROPOSAL_SENT' }, 'Sumi');
  }
  await shop.signIn('Farhana');
  await expect(page).toHaveURL(/:\d+\/$/);
  const total = page.getByTestId('step-totals-PROPOSAL_SENT');
  await expect(total).toHaveText('Proposal sent 3 leads ৳ 1,40,000');
  await expect(total).toBeInViewport();
});

test('follows the search and filters, and Back returns to them', async ({ page, shop }) => {
  await shop.addLead('Rina');
  await shop.addLead('Rima', { salesperson: 'Sumi' });
  await shop.addLead('নাসরিন', { phone: '01711000000' });
  await shop.signIn('Farhana');
  const leads = page.getByTestId('lead-list-item');
  const search = page.getByLabel('Search name or phone');
  await search.fill('নাস');
  await expect(leads).toHaveCount(1);
  await search.fill('01711-000');
  await expect(leads).toHaveCount(1);
  await search.fill('ri');
  await expect(leads).toHaveCount(2);
  await page.getByLabel('Salesperson').selectOption('Sumi');
  await expect(leads).toHaveCount(1);
  await leads.getByRole('link', { name: 'Rima' }).click();
  await expect(page.getByRole('heading', { name: 'Rima' })).toBeVisible();
  await page.goBack();
  await expect(search).toHaveValue('ri');
  await expect(leads).toHaveCount(1);
  await page.goBack();
  await expect(leads).toHaveCount(2);
  await search.fill('zzz');
  await expect(page.getByText('No leads match.')).toBeVisible();
  await page.getByRole('button', { name: 'Clear search and filters' }).click();
  await expect(leads).toHaveCount(3);
});
