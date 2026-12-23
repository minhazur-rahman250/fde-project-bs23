import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type FormEvent } from 'react';
import { Navigate, useLocation } from 'react-router';
import { answer, api, ApiFailure } from '../api/client';
import type { SignInState } from '../components/Layout';
import { TextField } from '../components/Field';
import { Page, Panel } from '../components/Page';
import { Submit } from '../components/parts';
import { filled, useSending } from '../components/useSending';
import { firstPage, mayOpen } from '../session/pages';
import { signIn, useSessionState } from '../session/session';
import styles from './SignInPage.module.css';

/** The wanted page, unless it is closed to this role or was someone else's (WEB-1, WEB-2). */
function useNextPage(): string {
  const { session, lastUserId } = useSessionState();
  const { from } = (useLocation().state ?? {}) as SignInState;
  if (!session) return '';
  const { id, role } = session.user;
  const samePerson = lastUserId === null || lastUserId === id;
  const wanted = from && from !== '/' && samePerson ? from : '';
  return wanted && mayOpen(role, wanted.split('?')[0]!) ? wanted : firstPage(role);
}

export function SignInPage() {
  const { session, ended } = useSessionState();
  const next = useNextPage();
  const queries = useQueryClient();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { form, busy, send, clear, errors, message } = useSending(['email', 'password']);

  // Nothing one person read may show for the next.
  useEffect(() => queries.clear(), [queries]);

  if (session) return <Navigate to={next} replace />;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void send(async () => {
      try {
        return await answer(api.POST('/auth/login', { body: filled({ email, password }) }));
      } catch (error) {
        if (!(error instanceof ApiFailure) || error.status !== 401) throw error;
        setPassword('');
        const wait = 'After 5 wrong tries, wait 15 minutes before trying again.';
        throw new ApiFailure(401, `${error.message}. ${wait}`);
      }
    }, signIn);
  };

  return (
    <main className={styles.main}>
      <Page title="Sign in">
        <p>Acme Textiles leave requests</p>
        {ended === 'expired' && <p role="status">Your sign-in has ended. Sign in again.</p>}
        <Panel>
          <form ref={form} onSubmit={submit} noValidate>
            <TextField
              label="Email"
              name="email"
              type="email"
              autoComplete="username"
              value={email}
              error={errors.email}
              onChange={(value) => (setEmail(value), clear('email'))}
            />
            <TextField
              label="Password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              error={errors.password}
              onChange={(value) => (setPassword(value), clear('password'))}
            />
            <Submit busy={busy} message={message}>
              Sign in
            </Submit>
          </form>
        </Panel>
      </Page>
    </main>
  );
}
