import { screen, waitFor } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { session } from '../src/lib/session.js';
import {
  answer,
  fakeApi,
  farhana,
  karim,
  NO_CONNECTION,
  open,
  refuse,
  RINA,
  sumi,
} from './fake-api.js';

const ENDED = refuse(401, 'NOT_SIGNED_IN', 'Sign in to continue.');

async function signIn(user: ReturnType<typeof open>) {
  await user.type(await screen.findByLabelText('Email'), 'someone@acme.test');
  await user.type(screen.getByLabelText('Password'), 'Lilies#2026');
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
}

describe('signing in', () => {
  test('opens the leads, and keeps the token only in this tab', async () => {
    const api = fakeApi({ 'POST /auth/login': answer(karim) });
    const user = open(`/leads/${RINA.id}`, null);
    await signIn(user);
    expect(await screen.findByRole('heading', { name: 'Leads' })).toBeTruthy();
    expect(window.location.pathname).toBe('/');
    expect(sessionStorage.getItem('session')).toContain('token-k');
    expect(localStorage.length).toBe(0);
    await screen.findByText('Rina');
    expect(api.to('GET /leads')[0]!.token).toBe('Bearer token-k');
    expect(api.sent.some(({ query }) => query.includes('token'))).toBe(false);
  });

  test('shows a refusal, keeps the email and clears the password', async () => {
    const wrong = refuse(401, 'WRONG_SIGN_IN', 'Email or password is wrong');
    fakeApi({ 'POST /auth/login': wrong });
    await signIn(open('/sign-in', null));
    expect((await screen.findByRole('alert')).textContent).toBe('Email or password is wrong');
    expect(screen.getByLabelText<HTMLInputElement>('Email').value).toBe('someone@acme.test');
    expect(screen.getByLabelText<HTMLInputElement>('Password').value).toBe('');
  });

  test('shows an error beside its field, and says when there is no connection', async () => {
    const fields = [{ field: 'email', message: 'Enter your email.' }];
    const api = fakeApi({ 'POST /auth/login': refuse(422, 'INVALID_FIELDS', 'x', { fields }) });
    const user = open('/sign-in', null);
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    await screen.findByText('Enter your email.');
    expect(screen.getByLabelText('Email').getAttribute('aria-describedby')).toBe(
      'sign-in-email-error',
    );
    api.replies['POST /auth/login'] = NO_CONNECTION;
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect((await screen.findByRole('alert')).textContent).toContain('could not reach the server');
    expect(api.to('POST /auth/login')).toHaveLength(2);
  });

  test('sends a signed-in person on to the leads', async () => {
    fakeApi({});
    open('/sign-in');
    expect(await screen.findByRole('heading', { name: 'Leads' })).toBeTruthy();
  });
});

describe('a session that ends', () => {
  /** Karim types a name; then saving finds that the sign-in has ended. */
  async function endWhileTyping() {
    const api = fakeApi({ 'POST /leads': ENDED, 'POST /auth/login': answer(karim) });
    const user = open('/leads/new');
    await user.type(await screen.findByLabelText("Customer's name"), 'Nasrin');
    await user.click(screen.getByRole('button', { name: 'Save lead' }));
    await screen.findByText('Your sign-in has ended. Sign in again.');
    expect(sessionStorage.getItem('session')).toBeNull();
    return { api, user };
  }

  test('gives the same person the page and typed values back', async () => {
    const { user } = await endWhileTyping();
    await signIn(user);
    const name = await screen.findByLabelText<HTMLInputElement>("Customer's name");
    expect(name.value).toBe('Nasrin');
    expect(window.location.pathname).toBe('/leads/new');
  });

  test('gives another person neither', async () => {
    const { api, user } = await endWhileTyping();
    api.replies['POST /auth/login'] = answer(sumi);
    await signIn(user);
    await screen.findByRole('heading', { name: 'Leads' });
    await user.click(screen.getByRole('link', { name: 'Add enquiry' }));
    const name = await screen.findByLabelText<HTMLInputElement>("Customer's name");
    expect(name.value).toBe('');
  });

  test('forgets a form that was left', async () => {
    fakeApi({});
    const user = open('/leads/new');
    await user.type(await screen.findByLabelText("Customer's name"), 'Nasrin');
    await user.click(screen.getByRole('link', { name: 'Back to the leads' }));
    await user.click(await screen.findByRole('link', { name: 'Add enquiry' }));
    const name = await screen.findByLabelText<HTMLInputElement>("Customer's name");
    expect(name.value).toBe('');
  });

  test('signing out forgets the token and what was loaded', async () => {
    const api = fakeApi({ 'POST /auth/login': answer(farhana) });
    const user = open('/');
    await screen.findByText('Rina');
    await user.click(screen.getByRole('button', { name: 'Sign out' }));
    await screen.findByRole('heading', { name: 'Sign in' });
    expect(session.get()).toBeNull();
    expect(screen.queryByText('Your sign-in has ended. Sign in again.')).toBeNull();
    api.replies['GET /leads'] = NO_CONNECTION;
    await signIn(user);
    await screen.findByRole('heading', { name: 'Leads' });
    await waitFor(() => expect(api.to('GET /leads').length).toBeGreaterThan(1));
    expect(screen.queryByText('Rina')).toBeNull();
  });
});
