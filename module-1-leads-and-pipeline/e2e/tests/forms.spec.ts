import { expect, expectNoSidewaysScroll, PHONE_SCREEN, test, type Page } from './test.js';

async function fill(page: Page, phone: string) {
  await page.getByLabel("Customer's name").fill('Rina');
  await page.getByLabel('Phone').fill(phone);
  await page.getByLabel('Source').selectOption('Facebook');
  await page.getByLabel('Note').fill('Wedding stage');
  await page.getByLabel('Expected amount').fill('50000');
}

test(
  'saves a lead with the keyboard on a small screen',
  { tag: '@main' },
  async ({ page, shop, browserName }) => {
    await page.setViewportSize(PHONE_SCREEN);
    await shop.addLead('Older lead');
    await shop.signIn('Karim');
    const goTo = async (id: string) => {
      for (let presses = 0; presses < 20; presses += 1) {
        await page.keyboard.press('Tab');
        if (await page.getByTestId(id).evaluate((item) => item === document.activeElement)) return;
      }
      throw new Error(`${id} was not reached with the keyboard`);
    };
    // Safari's Tab key skips links until its user turns that on, so there the link is clicked.
    if (browserName === 'webkit') {
      await page.getByTestId('leads-add').click();
    } else {
      await goTo('leads-add');
      await page.keyboard.press('Enter');
    }
    await expect(page.getByRole('heading', { name: 'New lead' })).toBeFocused();
    await goTo('lead-form-name');
    await page.keyboard.type('Rina');
    await goTo('lead-form-phone');
    await page.keyboard.type('01711000000');
    await goTo('lead-form-source');
    await page.keyboard.type('Facebook');
    await goTo('lead-form-amount');
    await page.keyboard.type('50000');
    await expectNoSidewaysScroll(page);
    await goTo('lead-form-submit');
    await page.keyboard.press('Enter');

    await expect(page.getByText('Lead saved.')).toBeVisible();
    await expect(page.getByTestId('lead-list-item')).toHaveCount(2);
    await expect(page.getByTestId('lead-list-item').first()).toContainText('Rina');
    await expectNoSidewaysScroll(page);
  },
);

test('keeps typed values when a save is refused', { tag: '@main' }, async ({ page, shop }) => {
  await shop.signIn('Karim');
  await page.getByRole('link', { name: 'Add enquiry' }).click();
  await fill(page, '01711');
  await page.getByRole('button', { name: 'Save lead' }).click();

  const phone = page.getByLabel('Phone');
  await expect(phone).toHaveAttribute('aria-invalid', 'true');
  await expect(phone).toBeFocused();
  await expect(phone).toHaveAccessibleDescription(/^Enter a Bangladesh mobile number/);
  await expect(page.locator('.field-error')).toHaveCount(1);
  await expect(phone).toHaveValue('01711');
  await expect(page.getByLabel("Customer's name")).toHaveValue('Rina');
  await expect(page.getByLabel('Source')).toHaveValue('FACEBOOK');
  await expect(page.getByLabel('Note')).toHaveValue('Wedding stage');
  await expect(page.getByLabel('Expected amount')).toHaveValue('50000');
});

test('saves an edit and shows it', async ({ page, shop }) => {
  await shop.openLead('Karim', await shop.addLead('Rina'));
  await page.getByRole('link', { name: 'Edit' }).click();
  await page.getByLabel('Expected amount').fill('1,40,000');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Changes saved.')).toBeVisible();
  await expect(page.getByText('৳ 1,40,000')).toBeVisible();
});

test('keeps an edit that is refused, and loads the latest', async ({ page, shop }) => {
  const rina = await shop.addLead('Rina');
  await shop.openLead('Karim', rina);
  await page.getByRole('link', { name: 'Edit' }).click();
  await page.getByLabel('Note').fill('Two stages');
  const changed = { name: 'Rina', source: 'PHONE', amount: 45000, version: rina.version };
  const { phone } = await shop.send<{ phone: string }>('Farhana', 'GET', `/leads/${rina.id}`);
  await shop.send('Farhana', 'PATCH', `/leads/${rina.id}`, { ...changed, phone });

  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByLabel('Note')).toHaveValue('Two stages');
  await page.getByRole('button', { name: 'Load the latest' }).click();
  await expect(page.getByLabel('Expected amount')).toHaveValue('45000');
  await page.getByLabel('Note').fill('Two stages');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Changes saved.')).toBeVisible();
  await expect(page.getByText('Two stages')).toBeVisible();
});

test('lets the owner save for a salesperson, and links to a saved phone', async ({
  page,
  shop,
}) => {
  await shop.signIn('Farhana');
  await page.getByRole('link', { name: 'Add enquiry' }).click();
  await fill(page, '01711-000000');
  await page.getByLabel('Salesperson').selectOption('Sumi');
  await page.getByRole('button', { name: 'Save lead' }).click();
  await expect(page.getByText('Lead saved.')).toBeVisible();

  await page.getByRole('link', { name: 'Add enquiry' }).click();
  await fill(page, '+880 1711 000000');
  await page.getByLabel('Salesperson').selectOption('Karim');
  await page.getByRole('button', { name: 'Save lead' }).click();
  await page.getByRole('link', { name: 'Open that lead' }).click();
  await expect(page.getByTestId('lead-salesperson')).toHaveText('Sumi');

  await page.getByRole('button', { name: 'Sign out' }).click();
  await shop.signInHere('Sumi');
  await expect(page.getByTestId('lead-list-item')).toContainText('Rina');
});
