import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { answer, api, asFailure } from '../api/client';
import { leaveTypesQuery } from '../api/queries';
import type { LeaveType } from '../api/types';
import { DateField, LongTextField, SelectField } from '../components/Field';
import { useAnnounce } from '../components/notice';
import { Page, Panel } from '../components/Page';
import { Button, EmptyMessage, Failure, Loading, Problem, Submit } from '../components/parts';
import { filled, useSending } from '../components/useSending';
import { isPicked } from '../format/dates';
import { previewLines } from '../format/preview';
import { applyDraft, EMPTY_DRAFT, keepDraft, type ApplyDraft } from '../session/session';
import styles from './ApplyPage.module.css';

const FIELDS = ['leave_type_id', 'start_date', 'end_date', 'reason'] as const;

/** Asks the API for the day count once type and both dates are chosen (APP-1, APP-3). */
function usePreview({ leave_type_id, start_date, end_date }: ApplyDraft) {
  const choices = { leave_type_id: Number(leave_type_id), start_date, end_date };
  return useQuery({
    queryKey: ['preview', choices],
    queryFn: ({ signal }) => answer(api.POST('/leave-requests/preview', { signal, body: choices })),
    enabled: Boolean(leave_type_id) && isPicked(start_date) && isPicked(end_date),
    // Another request may have used days since, so an old count is never shown again.
    gcTime: 0,
  });
}

function PreviewPanel({ preview }: { preview: ReturnType<typeof usePreview> }) {
  const failure = preview.error && asFailure(preview.error);
  return (
    <div>
      <div role="status" className={styles.preview}>
        {preview.isLoading && <p>Counting days...</p>}
        {preview.data &&
          previewLines(preview.data).map((line) => (
            <p key={line.text} className={line.short ? styles.short : undefined}>
              {line.text}
            </p>
          ))}
      </div>
      {failure && failure.status !== 422 && (
        <>
          <Problem>The day count could not be loaded.</Problem>
          <Button onClick={() => void preview.refetch()}>Try again</Button>
        </>
      )}
    </div>
  );
}

function ApplyForm({ types }: { types: LeaveType[] }) {
  const [draft, setDraft] = useState(applyDraft);
  const { form, busy, send, clear, errors, message } = useSending(FIELDS);
  const navigate = useNavigate();
  const announce = useAnnounce();
  const queries = useQueryClient();
  const preview = usePreview(draft);
  const refused = preview.error ? asFailure(preview.error).fields : {};

  const change = (field: keyof ApplyDraft) => (value: string) => {
    const next = { ...draft, [field]: value };
    setDraft(next);
    keepDraft(next);
    clear(field);
  };
  const field = (name: keyof ApplyDraft) => ({
    name,
    value: draft[name],
    error: errors[name] ?? refused[name],
    onChange: change(name),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const leaveType = draft.leave_type_id && Number(draft.leave_type_id);
    const body = filled({ ...draft, leave_type_id: leaveType as number });
    void send(
      () => answer(api.POST('/leave-requests', { body })),
      () => {
        keepDraft(EMPTY_DRAFT);
        void queries.invalidateQueries();
        announce('Request sent.', '/my-requests');
        void navigate('/my-requests');
      },
    );
  };

  return (
    <form ref={form} onSubmit={submit} noValidate>
      <SelectField
        label="Leave type"
        empty="Choose a leave type"
        choices={types.map((type) => ({ value: type.id, label: type.name }))}
        {...field('leave_type_id')}
      />
      <DateField label="Start date" {...field('start_date')} />
      <DateField label="End date" {...field('end_date')} />
      <PreviewPanel preview={preview} />
      <LongTextField label="Reason" hint="Up to 500 characters" {...field('reason')} />
      <Submit busy={busy} message={message}>
        Send request
      </Submit>
    </form>
  );
}

export function ApplyPage() {
  const types = useQuery(leaveTypesQuery());
  return (
    <Page title="Apply for leave">
      {types.isPending && <Loading />}
      {types.isError && <Failure error={types.error} onRetry={() => void types.refetch()} />}
      {types.data?.length === 0 && <EmptyMessage>No leave types yet.</EmptyMessage>}
      {types.data && types.data.length > 0 && (
        <Panel narrow>
          <ApplyForm types={types.data} />
        </Panel>
      )}
    </Page>
  );
}
