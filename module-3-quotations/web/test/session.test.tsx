import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import {
  answer,
  AT,
  dealsOf,
  DONE,
  fakeApi,
  farida,
  HASAN,
  listed,
  mitu,
  NO_CONNECTION,
  open,
  rafiq,
  refuse,
  wrong,
} from './fake-api.js';

const heading = (name: string) => screen.findByRole('heading', { level: 1, name });
const refused = refuse(401, 'NOT_SIGNED_IN');

async function fillIn(user: ReturnType<typeof open>, email = 'rafiq@acme.test') {
  await user.type(await screen.findByLabelText('Email'), email);
  await user.type(screen.getByLabelText('Password'), 'Teakwood#2026');
  await user.click(screen.getByTestId('sign-in-submit'));
}

describe('sign in', () => {
  test('opens the first page, without sending an empty code', async () => {
    const api = fakeApi({ 'POST /auth/sign-in': answer(rafiq) });
    await fillIn(open('/products', null));
    await heading('My deals');
    expect(api.to('POST /auth/sign-in')[0]!.body).toEqual({
      email: 'rafiq@acme.test',
      password: 'Teakwood#2026',
    });
    expect(api.to('GET /deals')[0]!.token).toBe('Bearer token-r');
  });

  test('says that the email or password is wrong and forgets the password', async () => {
    fakeApi({ 'POST /auth/sign-in': refuse(401, 'WRONG_SIGN_IN') });
    await fillIn(open('/sign-in', null));
    expect((await screen.findByRole('alert')).textContent).toContain('email or password is wrong');
    expect(screen.getByLabelText<HTMLInputElement>('Password').value).toBe('');
    expect(screen.getByLabelText<HTMLInputElement>('Email').value).toBe('rafiq@acme.test');
  });

  test('asks for a code only when the API does', async () => {
    const api = fakeApi({ 'POST /auth/sign-in': refuse(401, 'CODE_NEEDED') });
    const user = open('/sign-in', null);
    expect(screen.queryByLabelText('Code')).toBeNull();
    await fillIn(user, 'farida@acme.test');
    const code = await screen.findByLabelText('Code');
    expect(document.activeElement).toBe(code);
    expect(screen.queryByRole('alert')).toBeNull();
    api.replies['POST /auth/sign-in'] = refuse(401, 'WRONG_CODE');
    await user.type(code, '000000{Enter}');
    expect((await screen.findByRole('alert')).textContent).toContain('wrong or too old');
    api.replies['POST /auth/sign-in'] = answer(farida);
    await user.type(screen.getByLabelText('Code'), '123456{Enter}');
    await screen.findByRole('heading', { level: 1, name: /^Sold in/ });
    expect(
      api.to('POST /auth/sign-in').map(({ body }) => (body as { code?: string }).code),
    ).toEqual([undefined, '000000', '123456']);
  });

  test('lets the person correct the email while the code is asked for', async () => {
    fakeApi({ 'POST /auth/sign-in': refuse(401, 'CODE_NEEDED') });
    const user = open('/sign-in', null);
    await fillIn(user, 'fari');
    await screen.findByLabelText('Code');
    const email = screen.getByLabelText<HTMLInputElement>('Email');
    await user.type(email, 'da@acme.test');
    expect(email.value).toBe('farida@acme.test');
  });

  test('says when the server cannot be reached', async () => {
    fakeApi({ 'POST /auth/sign-in': NO_CONNECTION });
    await fillIn(open('/sign-in', null));
    expect((await screen.findByRole('alert')).textContent).toContain('could not reach the server');
  });
});

describe('the session', () => {
  const formAgain = async () => (await screen.findByLabelText<HTMLInputElement>('Phone')).value;

  async function loseSession() {
    const api = fakeApi({ 'POST /deals': refused, 'POST /auth/sign-in': answer(rafiq) });
    const user = open('/deals/new');
    await user.type(await screen.findByLabelText('Phone'), '01711');
    await user.click(screen.getByTestId('deal-form-submit'));
    await screen.findByText('Your sign-in has ended. Sign in again.');
    return { api, user };
  }

  test('ends with the page and the typed deal kept for the same person', async () => {
    const { user } = await loseSession();
    await fillIn(user);
    expect(await formAgain()).toBe('01711');
    expect(window.location.pathname).toBe('/deals/new');
  });

  test('keeps nothing for another person', async () => {
    const { api, user } = await loseSession();
    api.replies['POST /auth/sign-in'] = answer(mitu);
    await fillIn(user, 'mitu@acme.test');
    await heading('My deals');
    await user.click(await screen.findByTestId('deals-new'));
    expect(await formAgain()).toBe('');
  });

  test.each([
    ['answers', DONE],
    ['cannot be reached', NO_CONNECTION],
  ])('ends in this tab when the person signs out and the API %s', async (_name, reply) => {
    const api = fakeApi({ 'POST /auth/sign-out': reply });
    const user = open('/');
    await user.click(await screen.findByTestId('layout-sign-out'));
    await heading('Sign in');
    expect(api.to('POST /auth/sign-out')).toHaveLength(1);
    expect(sessionStorage.length).toBe(0);
    expect(screen.queryByText('Your sign-in has ended. Sign in again.')).toBeNull();
  });
});

describe('language', () => {
  test('changes every part of a page and is kept', async () => {
    fakeApi({ 'GET /deals': dealsOf([]) });
    const user = open('/');
    await screen.findByText('No deals yet.');
    await user.click(screen.getByRole('button', { name: 'বাংলা' }));
    await heading('আমার ডিল');
    expect(document.documentElement.lang).toBe('bn');
    expect(document.title).toBe('আমার ডিল - কোটেশন');
    expect(localStorage.getItem('language')).toBe('bn');
    expect(screen.getByRole('main').textContent).not.toMatch(/[a-z]/i);
  });
});

describe('faults', () => {
  test('shows a way back when a page has a fault', async () => {
    fakeApi({
      [`GET ${AT}`]: answer({ ...HASAN, createdAt: null, salesperson: null }),
    });
    open(AT);
    expect((await screen.findByRole('alert')).textContent).toContain('Something went wrong');
    expect(screen.getByRole('link', { name: 'Go to the first page' })).toBeTruthy();
    (console.error as unknown as { mockClear: () => void }).mockClear();
  });

  test('says when a page does not exist', async () => {
    fakeApi();
    open('/deals');
    await heading('This page was not found.');
  });

  test('loads a page again after a failure', async () => {
    const api = fakeApi({ 'GET /deals': refuse(422, 'INVALID_FIELDS') });
    const user = open('/');
    const again = await screen.findByTestId('load-problem-retry');
    api.replies['GET /deals'] = dealsOf([listed]);
    await user.click(again);
    await screen.findByText('Mr Hasan');
  });
});

describe('my account', () => {
  test('changes the password and empties the fields', async () => {
    const api = fakeApi({ 'POST /me/password': wrong('newPassword', 'REQUIRED') });
    const user = open('/account');
    await user.type(await screen.findByLabelText('Present password'), 'Teakwood#2026');
    await user.click(screen.getByTestId('password-form-submit'));
    const next = screen.getByLabelText<HTMLInputElement>('New password');
    await waitFor(() => expect(document.activeElement).toBe(next));
    api.replies['POST /me/password'] = DONE;
    await user.type(next, 'Mahogany&Oak7{Enter}');
    await screen.findByText(/The password is changed/);
    expect(next.value).toBe('');
  });

  test('turns two-step sign-in on and off', async () => {
    const key = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';
    const api = fakeApi({
      'POST /me/two-step': answer({ key, address: `otpauth://totp/x?secret=${key}` }),
      'POST /me/two-step/confirm': wrong('code', 'WRONG_CODE'),
      'POST /me/two-step/turn-off': DONE,
    });
    const user = open('/account');
    await user.click(await screen.findByTestId('two-step-start'));
    expect((await screen.findByTestId('two-step-key')).textContent).toBe(key);
    expect(screen.getByRole('img', { name: /Picture with the key/ })).toBeTruthy();
    await user.type(screen.getByLabelText('Code'), '000000{Enter}');
    await screen.findByText('This code is wrong or too old.');
    api.replies['POST /me/two-step/confirm'] = DONE;
    api.replies['GET /me'] = answer({ ...rafiq.user, twoStepOn: true });
    fireEvent.change(screen.getByLabelText('Code'), { target: { value: '123456' } });
    await user.click(screen.getByTestId('two-step-submit'));
    await screen.findByText('Two-step sign-in is on.');
    await screen.findByRole('button', { name: 'Turn off' });
    api.replies['GET /me'] = answer(rafiq.user);
    await user.type(await screen.findByLabelText('Code'), '654321{Enter}');
    await screen.findByText('Two-step sign-in is off.');
  });
});
