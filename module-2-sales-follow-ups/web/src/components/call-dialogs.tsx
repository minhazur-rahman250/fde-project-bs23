import { useState } from 'react';
import type { ApiError } from '../api/client.js';
import { useCancelCall, useFinishCall, useMoveCall, usePlanCall } from '../api/queries.js';
import type { Call, CallKind } from '../api/types.js';
import { showNotice } from '../lib/notice.js';
import { dhakaClock, dhakaDate } from '../words/dates.js';
import type { TextKey } from '../words/en.js';
import { useWords } from '../words/words.js';
import { Dialog } from './dialog.js';
import { TextArea, TextField } from './fields.js';
import { Form } from './form.js';

const YEAR = 365;
const SHORTCUTS = [
  { text: 'tomorrow', days: 1 },
  { text: 'inThreeDays', days: 3 },
  { text: 'inOneWeek', days: 7 },
] as const;
const KINDS: CallKind[] = ['CALL', 'MEETING'];

interface When {
  date: string;
  time: string;
}

interface WhenFieldsProps {
  id: string;
  when: When;
  onChange: (when: When) => void;
  error: ApiError | null;
}

/** A date and a time in Dhaka, with a press for the usual dates. */
function WhenFields({ id, when, onChange, error }: WhenFieldsProps) {
  const { t } = useWords();
  const now = new Date();
  return (
    <div className="when">
      <TextField
        id={`${id}-date`}
        label={t('date')}
        type="date"
        min={dhakaDate(now)}
        max={dhakaDate(now, YEAR)}
        value={when.date}
        onChange={(date) => onChange({ ...when, date })}
        error={error?.fields.date}
      />
      <TextField
        id={`${id}-time`}
        label={t('time')}
        type="time"
        value={when.time}
        onChange={(time) => onChange({ ...when, time })}
        error={error?.fields.time}
      />
      <div className="shortcuts">
        {SHORTCUTS.map(({ text, days }) => (
          <button
            key={text}
            type="button"
            className="small"
            data-testid={`${id}-${text}`}
            aria-pressed={when.date === dhakaDate(now, days)}
            onClick={() => onChange({ ...when, date: dhakaDate(now, days) })}
          >
            {t(text)}
          </button>
        ))}
      </div>
    </div>
  );
}

const Leave = ({ onClose }: { onClose: () => void }) => (
  <button type="button" data-testid="dialog-cancel" onClick={onClose}>
    {useWords().t('cancel')}
  </button>
);

const closing = (onClose: () => void, text: TextKey) => ({
  onSuccess: () => {
    onClose();
    showNotice(text);
  },
});

export function PlanDialog({ leadId, onClose }: { leadId: string; onClose: () => void }) {
  const { t } = useWords();
  const plan = usePlanCall(leadId);
  const [kind, setKind] = useState<CallKind>('CALL');
  const [when, setWhen] = useState<When>({ date: '', time: '' });
  const [note, setNote] = useState('');
  return (
    <Dialog title={t('planCall')} onClose={onClose}>
      <Form
        id="plan-form"
        error={plan.error}
        sending={plan.isPending}
        submitLabel={t('plan')}
        onSubmit={() => plan.mutate({ kind, ...when, note }, closing(onClose, 'callPlanned'))}
        leave={<Leave onClose={onClose} />}
      >
        <fieldset className="choices">
          <legend>{t('kind')}</legend>
          {KINDS.map((each) => (
            <label key={each}>
              <input
                type="radio"
                name="kind"
                data-testid={`plan-form-${each}`}
                checked={kind === each}
                onChange={() => setKind(each)}
              />
              {t(each)}
            </label>
          ))}
        </fieldset>
        <WhenFields id="plan-form" when={when} onChange={setWhen} error={plan.error} />
        <TextArea
          id="plan-form-note"
          label={t('noteOfCall')}
          value={note}
          onChange={setNote}
          error={plan.error?.fields.note}
        />
      </Form>
    </Dialog>
  );
}

interface CallDialogProps {
  call: Call;
  onClose: () => void;
}

/** Which call a dialog is about. */
const About = ({ call }: { call: Call }) => {
  const { t, dayAndTime } = useWords();
  return (
    <p className="about">
      <strong>{call.lead.name}</strong>
      <br />
      {t('nowAt', { time: dayAndTime(call.dueAt) })}
    </p>
  );
};

export function MoveDialog({ call, onClose }: CallDialogProps) {
  const { t } = useWords();
  const move = useMoveCall(call.id);
  const [when, setWhen] = useState<When>({ date: '', time: dhakaClock(call.dueAt) });
  const [reason, setReason] = useState('');
  return (
    <Dialog title={t('moveTitle')} onClose={onClose}>
      <About call={call} />
      <Form
        id="move-form"
        error={move.error}
        sending={move.isPending}
        submitLabel={t('move')}
        onSubmit={() => move.mutate({ ...when, reason }, closing(onClose, 'callMoved'))}
        leave={<Leave onClose={onClose} />}
      >
        <WhenFields id="move-form" when={when} onChange={setWhen} error={move.error} />
        <TextArea
          id="move-form-reason"
          label={t('whyMoved')}
          value={reason}
          onChange={setReason}
          error={move.error?.fields.reason}
        />
      </Form>
    </Dialog>
  );
}

interface EndDialogProps extends CallDialogProps {
  id: string;
  title: TextKey;
  question: TextKey;
  submit: TextKey;
  done: TextKey;
  field: string;
  change: ReturnType<typeof useFinishCall>;
}

/** Ends a call with a few words. */
function EndDialog(props: EndDialogProps) {
  const { call, onClose, id, title, question, submit, done, field, change } = props;
  const { t } = useWords();
  const [text, setText] = useState('');
  return (
    <Dialog title={t(title)} onClose={onClose}>
      <About call={call} />
      <Form
        id={id}
        error={change.error}
        sending={change.isPending}
        submitLabel={t(submit)}
        onSubmit={() => change.mutate(text, closing(onClose, done))}
        leave={<Leave onClose={onClose} />}
      >
        <TextArea
          id={`${id}-text`}
          label={t(question)}
          value={text}
          onChange={setText}
          error={change.error?.fields[field]}
        />
      </Form>
    </Dialog>
  );
}

export const FinishDialog = (props: CallDialogProps) => (
  <EndDialog
    {...props}
    id="finish-form"
    title="finishTitle"
    question="whatHappened"
    submit="finishTitle"
    done="callDone"
    field="whatHappened"
    change={useFinishCall(props.call.id)}
  />
);

export const CancelDialog = (props: CallDialogProps) => (
  <EndDialog
    {...props}
    id="cancel-form"
    title="cancelTitle"
    question="whyCancelled"
    submit="cancelCall"
    done="callCancelled"
    field="reason"
    change={useCancelCall(props.call.id)}
  />
);
