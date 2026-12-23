import { expect, test } from './test.js';

test('hides the hand-over action from a salesperson', async ({ page, shop }) => {
  await shop.openLead('Karim', await shop.addLead('Rina'));
  await expect(page.getByRole('button', { name: 'Proposal sent' })).toBeVisible();
  await expect(page.getByTestId('hand-over-submit')).toHaveCount(0);
  await expect(page.getByText('Hand over')).toHaveCount(0);
});

test('offers only the allowed steps', async ({ page, shop }) => {
  await shop.openLead('Karim', await shop.addLead('Rina'));
  const steps = page.getByRole('region', { name: 'Move to' }).getByRole('button');
  await expect(steps).toHaveText(['Proposal sent', 'Lost']);
});

test('shows a closed lead without actions', async ({ page, shop }) => {
  const rina = await shop.addLead('Rina');
  await shop.move(rina, { step: 'LOST', lostReason: 'TOO_EXPENSIVE' });
  await shop.openLead('Karim', rina);
  await expect(page.getByText('Too expensive', { exact: true })).toBeVisible();
  await expect(page.getByText('Wedding stage')).toBeVisible();
  await expect(page.getByText('This lead is closed.')).toBeVisible();
  await expect(page.getByTestId('lead-edit')).toHaveCount(0);
  await expect(page.getByRole('main').getByRole('button')).toHaveCount(0);
});

test('shows a move in words and Dhaka time', async ({ page, shop }) => {
  const rina = await shop.addLead('Rina', { on: '2026-12-02 10:00' });
  await shop.setTime('2026-12-03 11:20');
  await shop.move(rina, { step: 'PROPOSAL_SENT' });
  await shop.setTime('2026-12-09 10:00');
  await shop.openLead('Karim', rina);
  await expect(page.getByTestId('history-entry')).toHaveText([
    'Karim moved Rina to Proposal sent, 3 Dec, 11:20',
  ]);
});

test('hands over a lead on the screen', { tag: '@main' }, async ({ page, shop }) => {
  await shop.openLead('Farhana', await shop.addLead('Rina'));
  await page.getByLabel('Give this lead to').selectOption('Sumi');
  await page.getByRole('button', { name: 'Give lead' }).click();
  await expect(page.getByText('Lead given to Sumi.')).toBeVisible();
  await expect(page.getByTestId('lead-salesperson')).toHaveText('Sumi');
  await expect(page.getByTestId('history-entry')).toHaveText([
    'Farhana gave Rina from Karim to Sumi, 9 Dec, 10:00',
  ]);
});

test('asks once before Won, and Cancel changes nothing', async ({ page, shop }) => {
  const rina = await shop.addLead('Rina');
  await shop.move(rina, { step: 'PROPOSAL_SENT' });
  await shop.openLead('Karim', rina);
  const won = page.getByTestId('step-actions-WON');
  const dialog = page.getByRole('dialog', {
    name: 'Mark Rina as Won? A closed lead cannot be changed.',
  });
  await won.click();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(won).toBeFocused();
  await won.click();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.getByTestId('history-entry')).toHaveCount(1);

  await won.click();
  await dialog.getByRole('button', { name: 'Mark as Won' }).click();
  await expect(page.getByText('Moved to Won.')).toBeVisible();
  await expect(page.getByText('This lead is closed.')).toBeVisible();
});

test(
  'loses a lead only with a reason, and Other needs text',
  { tag: '@main' },
  async ({ page, shop }) => {
    await shop.openLead('Karim', await shop.addLead('Rina'));
    await page.getByRole('button', { name: 'Lost' }).click();
    const reason = page.getByTestId('lost-form-reason');
    const submit = page.getByRole('button', { name: 'Mark as Lost' });
    await submit.click();
    await expect(reason).toHaveAttribute('aria-invalid', 'true');
    await reason.selectOption('Other');
    await submit.click();
    await expect(page.getByLabel('Say why')).toHaveAttribute('aria-invalid', 'true');
    await page.getByLabel('Say why').fill('Moved abroad');
    await submit.click();
    await expect(page.getByText('Moved to Lost.')).toBeVisible();
    await expect(page.getByTestId('history-entry')).toHaveText([
      'Karim moved Rina to Lost, 9 Dec, 10:00. Reason: Moved abroad',
    ]);
  },
);
