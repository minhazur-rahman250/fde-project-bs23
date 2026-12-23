import { useState } from 'react';
import { Link } from 'react-router';
import { useAddSalesperson, useSalespeople, useSetActive } from '../api/queries.js';
import type { Salesperson } from '../api/types.js';
import { Dialog } from '../components/dialog.js';
import { TextField } from '../components/fields.js';
import { Form } from '../components/form.js';
import { PlusIcon } from '../components/icons.js';
import { LoadProblem, Loading, Mark, PageHeading, Refused } from '../components/parts.js';
import { showNotice } from '../lib/notice.js';
import { useWords } from '../words/words.js';

export function SalespeoplePage() {
  const { t } = useWords();
  const salespeople = useSalespeople();
  const [isAdding, setIsAdding] = useState(false);
  return (
    <>
      <div className="title-row">
        <PageHeading>{t('salespeople')}</PageHeading>
        <button
          type="button"
          className="primary"
          data-testid="salespeople-add"
          onClick={() => setIsAdding(true)}
        >
          <PlusIcon /> {t('addSalesperson')}
        </button>
      </div>
      {salespeople.data ? (
        <ul className="people card">
          {salespeople.data.map((person) => (
            <PersonRow key={person.id} person={person} />
          ))}
        </ul>
      ) : salespeople.error ? (
        <LoadProblem error={salespeople.error} retry={salespeople.refetch} />
      ) : (
        <Loading />
      )}
      {isAdding && <AddDialog onClose={() => setIsAdding(false)} />}
    </>
  );
}

function PersonRow({ person }: { person: Salesperson }) {
  const { t, number } = useWords();
  const { id, name, email, active, plannedCalls } = person;
  const setActive = useSetActive(id);
  const [isAsking, setIsAsking] = useState(false);
  const change = (isActive: boolean) =>
    setActive.mutate(isActive, {
      onSuccess: () => {
        setIsAsking(false);
        showNotice(isActive ? 'salespersonActivated' : 'salespersonDeactivated');
      },
    });
  const text = active ? 'deactivate' : 'activate';
  return (
    <li data-testid="salesperson-row">
      <div>
        <p>
          <strong>{name}</strong> <Mark state={active ? 'active' : 'inactive'} />
        </p>
        <p className="quiet">{email}</p>
        <p className="quiet">
          {t('plannedCalls', { count: number(plannedCalls) })}
          {' · '}
          <Link to={`/leads?salespersonId=${id}`} aria-label={`${t('seeLeads')}: ${name}`}>
            {t('seeLeads')}
          </Link>
        </p>
      </div>
      <button
        type="button"
        data-testid={`salesperson-${text}`}
        aria-label={`${t(text)}: ${name}`}
        disabled={setActive.isPending}
        onClick={() => (active ? setIsAsking(true) : change(true))}
      >
        {t(text)}
      </button>
      {!isAsking && setActive.error && <Refused error={setActive.error} />}
      {isAsking && (
        <Dialog title={t('deactivate')} onClose={() => setIsAsking(false)}>
          <Form
            id="deactivate"
            error={setActive.error}
            sending={setActive.isPending}
            submitLabel={t('deactivate')}
            onSubmit={() => change(false)}
            help={<Link to={`/leads?salespersonId=${id}`}>{t('seeLeads')}</Link>}
            leave={
              <button type="button" data-testid="dialog-cancel" onClick={() => setIsAsking(false)}>
                {t('keep')}
              </button>
            }
          >
            <p>{t('askDeactivate', { name })}</p>
          </Form>
        </Dialog>
      )}
    </li>
  );
}

function AddDialog({ onClose }: { onClose: () => void }) {
  const { t } = useWords();
  const add = useAddSalesperson();
  const [person, setPerson] = useState({ name: '', email: '', password: '' });
  const field = (name: keyof typeof person) => ({
    id: `salesperson-form-${name}`,
    value: person[name],
    onChange: (value: string) => setPerson({ ...person, [name]: value }),
    error: add.error?.fields[name],
  });
  const onSuccess = () => {
    onClose();
    showNotice('salespersonAdded');
  };
  return (
    <Dialog title={t('addSalesperson')} onClose={onClose}>
      <Form
        id="salesperson-form"
        error={add.error}
        sending={add.isPending}
        submitLabel={t('addSalesperson')}
        onSubmit={() => add.mutate(person, { onSuccess })}
        leave={
          <button type="button" data-testid="dialog-cancel" onClick={onClose}>
            {t('cancel')}
          </button>
        }
      >
        <TextField label={t('personName')} {...field('name')} />
        <TextField label={t('email')} type="email" {...field('email')} />
        <TextField
          label={t('firstPassword')}
          type="password"
          autoComplete="new-password"
          hint={t('passwordHint')}
          {...field('password')}
        />
      </Form>
    </Dialog>
  );
}
