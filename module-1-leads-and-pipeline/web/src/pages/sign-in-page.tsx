import { useState, type FormEvent } from 'react';
import { Navigate } from 'react-router';
import { ApiError, signIn } from '../api/client.js';
import { TextField } from '../components/fields.js';
import { FlowerIcon } from '../components/icons.js';
import { ErrorMessage, PageHeading } from '../components/parts.js';
import { hasExpired, session, startSession } from '../lib/session.js';
import { useStore } from '../lib/store.js';

export function SignInPage() {
  const isSignedIn = useStore(session) !== null;
  const [address, setAddress] = useState('/');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<ApiError | null>(null);
  const [sending, setSending] = useState(false);
  if (isSignedIn) return <Navigate to={address} replace />;

  const submit = async () => {
    setSending(true);
    setError(null);
    try {
      setAddress(startSession(await signIn(email, password)));
    } catch (problem) {
      if (!(problem instanceof ApiError)) throw problem;
      setError(problem);
      if (problem.status === 401) setPassword('');
    } finally {
      setSending(false);
    }
  };
  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!sending) void submit();
  };
  const isAboutFields = Object.keys(error?.fields ?? {}).length > 0;

  return (
    <main className="sign-in">
      <p className="shop">
        <FlowerIcon /> Acme Blooms
      </p>
      <div>
        <PageHeading>Sign in</PageHeading>
        <p className="quiet">Every flower enquiry, from the first call to the order.</p>
      </div>
      {hasExpired() && !error && (
        <p className="message notice" role="status">
          Your sign-in has ended. Sign in again.
        </p>
      )}
      {error && !isAboutFields && <ErrorMessage>{error.message}</ErrorMessage>}
      <form onSubmit={onSubmit} noValidate>
        <TextField
          id="sign-in-email"
          label="Email"
          type="email"
          autoComplete="username"
          value={email}
          onChange={setEmail}
          error={error?.fields.email}
        />
        <TextField
          id="sign-in-password"
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={setPassword}
          error={error?.fields.password}
        />
        <button type="submit" className="primary" data-testid="sign-in-submit" disabled={sending}>
          Sign in
        </button>
      </form>
    </main>
  );
}
