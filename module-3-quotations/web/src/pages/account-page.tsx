import { useState } from 'react';
import { useChangePassword, useMe } from '../api/queries.js';
import { TextField } from '../components/fields.js';
import { Form } from '../components/form.js';
import { LoadProblem, Loading, PageHeading } from '../components/parts.js';
import { TwoStepSection } from '../components/two-step.js';
import { showNotice } from '../lib/notice.js';
import { useUser } from '../lib/use-user.js';
import { useWords } from '../words/words.js';

export function AccountPage() {
  const { t } = useWords();
  const user = useUser();
  const me = useMe();
  return (
    <div className="narrow">
      <div>
        <PageHeading>{t('account')}</PageHeading>
        <p className="quiet">
          {user.name}, {t(user.role)}
        </p>
      </div>
      {me.data ? (
        <TwoStepSection key={String(me.data.twoStepOn)} isOn={me.data.twoStepOn} />
      ) : me.error ? (
        <LoadProblem error={me.error} retry={me.refetch} />
      ) : (
        <Loading />
      )}
      <PasswordSection />
    </div>
  );
}

const EMPTY = { presentPassword: '', newPassword: '' };

function PasswordSection() {
  const { t } = useWords();
  const change = useChangePassword();
  const [typed, setTyped] = useState(EMPTY);
  const onSuccess = () => {
    setTyped(EMPTY);
    showNotice('passwordChanged');
  };
  const field = (name: keyof typeof EMPTY) => ({
    id: `password-form-${name}`,
    label: t(name),
    type: 'password' as const,
    value: typed[name],
    onChange: (value: string) => setTyped({ ...typed, [name]: value }),
    error: change.error?.fields[name],
  });
  return (
    <section className="card" aria-labelledby="password-heading">
      <h2 id="password-heading">{t('changePassword')}</h2>
      <Form
        id="password-form"
        error={change.error}
        sending={change.isPending}
        submitLabel={t('changePassword')}
        onSubmit={() => change.mutate(typed, { onSuccess })}
      >
        <TextField {...field('presentPassword')} autoComplete="current-password" />
        <TextField {...field('newPassword')} autoComplete="new-password" hint={t('passwordHint')} />
      </Form>
    </section>
  );
}
