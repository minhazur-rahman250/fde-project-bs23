import { screen, waitFor, within } from '@testing-library/react';
import { HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { currentSession, expire, signIn } from '../../src/session/session';
import { button, expectAccessible, heading, open, shows } from './app';
import { fail, KAMAL, leaveTypes, NASRIN, on, page, request, sessionOf, SHIRIN } from './fake-api';

beforeEach(() => {
  on('get /leave-requests', page([request()]));
  on('get /approvals', page([]));
  on('get /leave-types', leaveTypes(2026));
});

const signInAs = async (user: ReturnType<typeof open>['user'], email: string) => {
  await user.type(await screen.findByLabelText('Email'), email);
  await user.type(screen.getByLabelText('Password'), 'secret');
  await user.keyboard('{Enter}');
};

describe('signing in', () => {
  test.each([
    [SHIRIN, 'My requests', ['Apply', 'My requests', 'My balances']],
    [KAMAL, 'Approvals', ['Approvals', 'Apply', 'My requests', 'My balances']],
    [NASRIN, 'Approvals', ['Approvals', 'All requests', 'Employees', 'Teams', 'Leave types']],
  ])('opens the first page and the links of $role', async (person, first, links) => {
    const calls = on('post /auth/login', sessionOf(person));
    const app = open('/');
    await heading('Sign in');
    await expectAccessible();
    await signInAs(app.user, 'someone@acme.test');
    const title = await heading(first);
    await waitFor(() => expect(document.activeElement).toBe(title));
    await waitFor(() => expect(document.title).toBe(`${first} - Acme Leave`));
    expect(calls[0]?.body).toEqual({ email: 'someone@acme.test', password: 'secret' });
    const nav = within(screen.getByRole('navigation', { name: 'Main' }));
    expect(nav.getAllByRole('link').map((link) => link.textContent)).toEqual(links);
    await expectAccessible();
  });

  test('says when the email or password is wrong, and keeps only the email', async () => {
    on('post /auth/login', fail(401, 'Email or password is wrong'));
    const app = open('/sign-in');
    await signInAs(app.user, 'shirin@acme.test');
    expect((await screen.findByRole('alert')).textContent).toBe(
      'Email or password is wrong. After 5 wrong tries, wait 15 minutes before trying again.',
    );
    expect(screen.getByLabelText<HTMLInputElement>('Email').value).toBe('shirin@acme.test');
    expect(screen.getByLabelText<HTMLInputElement>('Password').value).toBe('');
  });

  test('names the empty fields', async () => {
    const calls = on(
      'post /auth/login',
      fail(422, 'Some fields need attention.', {
        email: 'Enter your email.',
        password: 'Enter your password.',
      }),
    );
    const app = open('/sign-in');
    await heading('Sign in');
    await app.user.click(button('Sign in'));
    const email = await screen.findByRole('textbox', {
      name: 'Email',
      description: 'Enter your email.',
    });
    expect(document.activeElement).toBe(email);
    expect(calls[0]?.body).toEqual({});
    await expectAccessible();
  });

  test('opens the page that was asked for first', async () => {
    on('post /auth/login', sessionOf(SHIRIN));
    // A freshly loaded page, where no one has signed out yet.
    vi.resetModules();
    const fresh = await import('./app');
    const app = fresh.open('/my-requests?status=pending');
    await signInAs(app.user, 'shirin@acme.test');
    await heading('My requests');
    expect(app.address()).toBe('/my-requests?status=pending');
  });
});

describe('the end of a session', () => {
  test('keeps the token in the tab only, and Sign out removes it', async () => {
    const calls = on('get /leave-requests', page([]));
    const app = open('/my-requests', SHIRIN);
    await shows('No requests yet');
    expect(calls[0]?.token).toBe('Bearer token-4');
    expect(sessionStorage).toHaveLength(1);
    expect(localStorage).toHaveLength(0);
    expect(document.cookie).toBe('');
    await app.user.click(button('Sign out'));
    await heading('Sign in');
    expect(sessionStorage).toHaveLength(0);
    expect(document.body.textContent).not.toContain('has ended');
  });

  test('an ended sign-in returns the same person to the same page with the draft', async () => {
    on('post /leave-requests', fail(401, 'Sign in to continue.'));
    on('post /auth/login', sessionOf(SHIRIN));
    const app = open('/apply', SHIRIN);
    await app.user.type(await screen.findByLabelText('Reason'), 'Eid at home');
    await app.user.click(button('Send request'));
    await shows('Your sign-in has ended. Sign in again.');
    expect(sessionStorage).toHaveLength(0);
    await signInAs(app.user, 'shirin@acme.test');
    const reason = await screen.findByLabelText<HTMLTextAreaElement>('Reason');
    expect(reason.value).toBe('Eid at home');
  });

  test('another person gets neither the page nor the draft', async () => {
    on('post /leave-requests', fail(401, 'Sign in to continue.'));
    on('post /auth/login', sessionOf(KAMAL));
    const app = open('/apply', SHIRIN);
    await app.user.type(await screen.findByLabelText('Reason'), 'Eid at home');
    await app.user.click(button('Send request'));
    await shows('Your sign-in has ended.');
    await signInAs(app.user, 'kamal@acme.test');
    await heading('Approvals');
    await app.user.click(screen.getByRole('link', { name: 'Apply' }));
    expect((await screen.findByLabelText<HTMLTextAreaElement>('Reason')).value).toBe('');
  });

  test('an answer to an older token does not end the new session', () => {
    signIn(sessionOf(SHIRIN));
    expire('token-of-yesterday');
    expect(currentSession().session?.user.id).toBe(SHIRIN.id);
  });
});

describe('pages that cannot be shown', () => {
  test('refuses a page of another role and an unknown address', async () => {
    const app = open('/employees', SHIRIN);
    await heading('You are not allowed to see this page.');
    await app.go('/nowhere');
    await heading('Page not found.');
    await expectAccessible();
    await app.user.click(screen.getByRole('link', { name: 'Go to My requests' }));
    await heading('My requests');
  });

  test('says when the server cannot be reached, after trying once more', async () => {
    const calls = on('get /leave-requests', () => HttpResponse.error());
    const app = open('/my-requests', SHIRIN);
    await shows('The server could not be reached. Check your connection and try again.');
    expect(calls).toHaveLength(2);
    on('get /leave-requests', page([request()]));
    await app.user.click(button('Try again'));
    await screen.findByRole('link', { name: '7 Jan 2027 to 11 Jan 2027' });
  });

  test('says the same when only the web server answers', async () => {
    on('get /leave-requests', () => new HttpResponse('<h1>502</h1>', { status: 502 }));
    open('/my-requests', SHIRIN);
    await shows('The server could not be reached.');
  });

  test('shows a message instead of a blank page when a page fails', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    // An answer that breaks the contract.
    on('get /leave-requests', page([{ id: 1 }]));
    open('/my-requests', SHIRIN);
    await heading('Something went wrong on this page.');
    button('Reload');
    screen.getByRole('navigation', { name: 'Main' });
    quiet.mockRestore();
  });

  test('shows markup in a name as plain text', async () => {
    on('get /leave-requests', page([request({ employee: { id: 9, name: '<b>Rubel</b>' } })]));
    open('/all-requests', NASRIN);
    await shows('<b>Rubel</b>');
    expect(document.querySelector('td b')).toBeNull();
  });
});
