import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { answer, api } from '../api/client';
import { leaveTypesQuery } from '../api/queries';
import type { LeaveType } from '../api/types';
import { TextField } from '../components/Field';
import { useAnnounce } from '../components/notice';
import { Page, Panel } from '../components/Page';
import {
  Button,
  Cell,
  EmptyMessage,
  Failure,
  Loading,
  Problem,
  Submit,
  Table,
} from '../components/parts';
import { filled, useSending } from '../components/useSending';
import { count } from '../format/words';
import styles from './LeaveTypesPage.module.css';

/** Digits become a number; anything else goes as typed, so the API explains what is wrong. */
const daysOf = (text: string) => (/^\d{1,9}$/.test(text.trim()) ? Number(text) : text) as number;

function YearlyDaysField({ type }: { type: LeaveType }) {
  const { id, name, year } = type;
  const [typed, setTyped] = useState<string | null>(null);
  const { form, busy, send, clear, errors, message } = useSending(['yearly_days']);
  const announce = useAnnounce();
  const queries = useQueryClient();
  const days = typed ?? String(type.yearly_days);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void send(
      () =>
        answer(
          api.PUT('/leave-types/{id}/entitlements/{year}', {
            params: { path: { id, year } },
            body: filled({ yearly_days: daysOf(days) }),
          }),
        ),
      (saved) => {
        announce(`${name} ${year}: ${count(saved.yearly_days, 'day')} saved.`);
        // The typed number stays on the screen until the list has it too.
        void queries.invalidateQueries().then(() => setTyped(null));
      },
    );
  };
  return (
    <form ref={form} onSubmit={submit} noValidate className={styles.days}>
      <TextField
        label={`${name}, ${year}`}
        name="yearly_days"
        numeric
        value={days}
        error={errors.yearly_days}
        onChange={(value) => (setTyped(value), clear('yearly_days'))}
      />
      <Button type="submit" busy={busy} aria-label={`Save ${name}, ${year}`}>
        Save
      </Button>
      {message && <Problem>{message}</Problem>}
    </form>
  );
}

function LeaveTypeForm({ year }: { year?: number }) {
  const [name, setName] = useState('');
  const [days, setDays] = useState('');
  const { form, busy, send, clear, errors, message } = useSending(['name', 'yearly_days']);
  const announce = useAnnounce();
  const queries = useQueryClient();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void send(
      () => answer(api.POST('/leave-types', { body: filled({ name, yearly_days: daysOf(days) }) })),
      (saved) => {
        setName('');
        setDays('');
        announce(`${saved.name} is added.`);
        void queries.invalidateQueries();
      },
    );
  };
  return (
    <form ref={form} onSubmit={submit} noValidate>
      <TextField
        label="Name"
        name="name"
        value={name}
        error={errors.name}
        onChange={(value) => (setName(value), clear('name'))}
      />
      <TextField
        label={year ? `Yearly days, from ${year}` : 'Yearly days'}
        name="yearly_days"
        numeric
        value={days}
        error={errors.yearly_days}
        onChange={(value) => (setDays(value), clear('yearly_days'))}
      />
      <Submit busy={busy} message={message}>
        Add leave type
      </Submit>
    </form>
  );
}

/** This year's and next year's days; the years come from the API's answer (ADM-1). */
export function LeaveTypesPage() {
  const now = useQuery(leaveTypesQuery());
  const thisYear = now.data?.[0]?.year;
  const next = useQuery({
    ...leaveTypesQuery((thisYear ?? 0) + 1),
    enabled: thisYear !== undefined,
  });
  const nextDays = new Map(next.data?.map((type) => [type.id, type]));
  const failed = [now, next].find((query) => query.isError);
  return (
    <Page title="Leave types">
      <Panel>
        {(now.isPending || (thisYear !== undefined && next.isPending)) && <Loading />}
        {failed && <Failure error={failed.error} onRetry={() => void failed.refetch()} />}
        {now.data?.length === 0 && (
          <EmptyMessage>No leave types yet. Add the first one below.</EmptyMessage>
        )}
        {thisYear !== undefined && next.data && (
          <Table
            caption="Yearly days"
            columns={['Leave type', String(thisYear), String(thisYear + 1)]}
          >
            {now.data?.map((type) => {
              const later = nextDays.get(type.id);
              return (
                <tr key={type.id}>
                  <Cell label="Leave type">{type.name}</Cell>
                  <Cell label={String(thisYear)}>
                    <YearlyDaysField type={type} />
                  </Cell>
                  <Cell label={String(thisYear + 1)}>
                    {later && <YearlyDaysField type={later} />}
                  </Cell>
                </tr>
              );
            })}
          </Table>
        )}
      </Panel>
      <Panel narrow>
        <h2>Add a leave type</h2>
        <LeaveTypeForm year={thisYear} />
      </Panel>
    </Page>
  );
}
