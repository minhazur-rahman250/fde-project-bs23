import { createHmac } from 'node:crypto';
import { expect, expectAccessible, test } from './test.js';

/** The code a phone app shows for a key at a moment (RFC 6238). */
function phoneCode(key: string, dhaka: string): string {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const bits = [...key].map((c) => letters.indexOf(c).toString(2).padStart(5, '0')).join('');
  const secret = Buffer.from(bits.match(/.{8}/g)!.map((byte) => Number.parseInt(byte, 2)));
  const step = Buffer.alloc(8);
  const seconds = Date.parse(`${dhaka.replace(' ', 'T')}:00+06:00`) / 1000;
  step.writeBigUInt64BE(BigInt(Math.floor(seconds / 30)));
  const hash = createHmac('sha1', secret).update(step).digest();
  const number = hash.readUInt32BE(hash.at(-1)! & 15) & 0x7fffffff;
  return String(number % 1_000_000).padStart(6, '0');
}

test('keeps typed values when the session ends', async ({ page, shop }) => {
  await shop.signIn('Rafiq', '/deals/new');
  await page.getByLabel("Customer's name").fill('Mr Hasan');
  await page.getByLabel('What do they want?').fill('A sofa set');
  await shop.setTime('2026-12-01 18:01');
  await page.getByTestId('deal-form-submit').click();
  await expect(page.getByText('Your sign-in has ended. Sign in again.')).toBeVisible();
  await shop.signInHere('Rafiq');
  await expect(page.getByLabel("Customer's name")).toHaveValue('Mr Hasan');
  await expect(page.getByLabel('What do they want?')).toHaveValue('A sofa set');
});

test('signs in with a code on the screen', { tag: '@main' }, async ({ page, shop }) => {
  await shop.signIn('Farida', '/account');
  await page.getByTestId('two-step-start').click();
  const key = (await page.getByTestId('two-step-key').textContent())!;
  await expect(page.getByRole('img', { name: /Picture with the key/ })).toBeVisible();
  await expectAccessible(page);
  await page.getByLabel('Code').fill(phoneCode(key, '2026-12-01 10:00'));
  await page.getByRole('button', { name: 'Turn on' }).click();
  await expect(page.getByTestId('layout-notice')).toHaveText('Two-step sign-in is on.');
  await page.getByTestId('layout-sign-out').click();
  await shop.setTime('2026-12-01 10:05');
  await shop.signInHere('Farida');
  await expect(page.getByLabel('Code')).toBeFocused();
  await expectAccessible(page);
  await page.keyboard.type(phoneCode(key, '2026-12-01 10:05'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Sold in Dec 2026' })).toBeVisible();
});

test('switches the language and remembers it', async ({ page, shop }) => {
  const deal = await shop.addDeal('Mitu', 'রহিমা বেগম', 'একটি আলমারি');
  await shop.quote('Mitu', deal, { 'কাঠের আলমারি': 4 });
  await shop.signIn('Mitu');
  await page.getByRole('button', { name: 'বাংলা' }).click();
  await expect(page.getByRole('heading', { name: 'আমার ডিল' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'আমার ডিল' })).toBeVisible();
  await expect(page.getByTestId('deal-row')).toContainText('৳ ১,৫২,০০০');
  for (const address of [
    '/',
    '/deals/new',
    deal,
    `${deal}/edit`,
    `${deal}/quotation`,
    '/account',
  ]) {
    await shop.open(address);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText('লোড হচ্ছে…')).toHaveCount(0);
    // Only what people typed, which is kept as it is, is in English letters.
    const typed = /Mitu|Armchair|Cushion|Dining set|Small sofa|Sofa/g;
    const text = (await page.getByRole('main').innerText()).replace(typed, '');
    expect(text, address).not.toMatch(/[a-z]/i);
    await expectAccessible(page);
  }
});

test('moves the keyboard to a new page before anyone can type', async ({ page, shop }) => {
  await page.addInitScript(() => {
    new MutationObserver((_, observer) => {
      if (!document.querySelector('[data-testid=sign-in-email]')) return;
      observer.disconnect();
      document.documentElement.dataset.keyboardAt = document.activeElement?.tagName;
    }).observe(document, { childList: true, subtree: true });
  });
  await shop.open('/sign-in');
  await expect(page.locator('html')).toHaveAttribute('data-keyboard-at', 'H1');
});
