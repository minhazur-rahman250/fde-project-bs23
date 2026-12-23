import { useLayoutEffect, useRef, useState } from 'react';
import { Navigate } from 'react-router';
import { ApiError, signIn } from '../api/client.js';
import { TextField } from '../components/fields.js';
import { Form } from '../components/form.js';
import { ShirtIcon } from '../components/icons.js';
import { LanguageSwitch } from '../components/language-switch.js';
import { PageHeading } from '../components/parts.js';
import { hasExpired, session, startSession } from '../lib/session.js';
import { useStore } from '../lib/store.js';
import { useWords } from '../words/words.js';

export function SignInPage() {
  const { t } = useWords();
  const isSignedIn = useStore(session) !== null;
  const [address, setAddress] = useState('/');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [needsCode, setNeedsCode] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [sending, setSending] = useState(false);
  if (isSignedIn) return <Navigate to={address} replace />;

  const refused = (problem: ApiError) => {
    const wantsCode = problem.code === 'CODE_NEEDED';
    if (wantsCode) setNeedsCode(true);
    // The question for the code is not a mistake of the person.
    setError(wantsCode && !needsCode ? null : problem);
    setCode('');
    if (problem.code === 'WRONG_SIGN_IN') setPassword('');
  };
  const submit = async () => {
    setSending(true);
    setError(null);
    try {
      setAddress(startSession(await signIn(email, password, needsCode ? code : undefined)));
    } catch (problem) {
      if (!(problem instanceof ApiError)) throw problem;
      refused(problem);
    } finally {
      setSending(false);
    }
  };

  return (
    <main className="sign-in">
      <div className="title-row">
        <p className="shop">
          <ShirtIcon />
          <span>
            {t('shop')} <small>{t('app')}</small>
          </span>
        </p>
        <LanguageSwitch />
      </div>
      <div className="card">
        <PageHeading>{t('signIn')}</PageHeading>
        <p className="quiet">{t('promise')}</p>
        {hasExpired() && !error && !needsCode && (
          <p className="message" role="status">
            {t('signInEnded')}
          </p>
        )}
        <Form
          id="sign-in"
          error={error}
          sending={sending}
          submitLabel={t('signIn')}
          onSubmit={() => void submit()}
        >
          <TextField
            id="sign-in-email"
            label={t('email')}
            type="email"
            autoComplete="username"
            value={email}
            onChange={setEmail}
            error={error?.fields.email}
          />
          <TextField
            id="sign-in-password"
            label={t('password')}
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={setPassword}
            error={error?.fields.password}
          />
          {needsCode && <CodeField code={code} onChange={setCode} />}
        </Form>
      </div>
    </main>
  );
}

/** Appears when the API asks for a code, says so, and takes the keyboard. */
function CodeField({ code, onChange }: { code: string; onChange: (code: string) => void }) {
  const { t } = useWords();
  const place = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => place.current?.querySelector('input')?.focus(), []);
  return (
    <div role="status" ref={place}>
      <TextField
        id="sign-in-code"
        label={t('code')}
        hint={t('codeHint')}
        inputMode="numeric"
        autoComplete="one-time-code"
        value={code}
        onChange={onChange}
      />
    </div>
  );
}
