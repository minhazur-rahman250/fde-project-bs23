import { useState, type FormEvent } from 'react';
import type { ApiError } from '../api/client.js';
import type { Lead, LostReason, Move, Step } from '../api/types.js';
import { choicesOf, REASON_LABELS, STEP_LABELS } from '../lib/labels.js';
import { ConfirmDialog } from './confirm-dialog.js';
import { SelectField, TextField } from './fields.js';

interface Props {
  lead: Lead;
  onMove: (move: Move) => void;
  error: ApiError | null;
  sending: boolean;
}

/** One button for each step the API allows. Won asks once, and Lost asks why. */
export function StepActions({ lead, onMove, error, sending }: Props) {
  const [asking, setAsking] = useState<Step | null>(null);
  const stop = () => setAsking(null);
  const choose = (step: Step) => {
    if (step === 'WON' || step === 'LOST') setAsking(step);
    else onMove({ step });
  };
  return (
    <section className="card" aria-labelledby="move-heading">
      <h2 id="move-heading">Move to</h2>
      <div className="buttons">
        {lead.allowedSteps.map((step) => (
          <button
            key={step}
            type="button"
            className={step === 'LOST' ? '' : 'primary'}
            data-testid={`step-actions-${step}`}
            disabled={sending}
            onClick={() => choose(step)}
          >
            {STEP_LABELS[step]}
          </button>
        ))}
      </div>
      {asking === 'WON' && (
        <ConfirmDialog
          question={`Mark ${lead.name} as Won? A closed lead cannot be changed.`}
          confirmLabel="Mark as Won"
          sending={sending}
          onConfirm={() => {
            stop();
            onMove({ step: 'WON' });
          }}
          onCancel={stop}
        />
      )}
      {asking === 'LOST' && (
        <LostForm onMove={onMove} onCancel={stop} error={error} sending={sending} />
      )}
    </section>
  );
}

type LostFormProps = Omit<Props, 'lead'> & { onCancel: () => void };

function LostForm({ onMove, onCancel, error, sending }: LostFormProps) {
  const [reason, setReason] = useState('');
  const [text, setText] = useState('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const lostReason = (reason || null) as LostReason | null;
    onMove({ step: 'LOST', lostReason, lostReasonText: reason === 'OTHER' ? text : null });
  };
  return (
    <form className="panel" aria-label="Why was the lead lost?" onSubmit={submit} noValidate>
      <SelectField
        id="lost-form-reason"
        label="Why was the lead lost?"
        empty="Choose a reason"
        choices={choicesOf(REASON_LABELS)}
        value={reason}
        onChange={setReason}
        error={error?.fields.lostReason}
      />
      {reason === 'OTHER' && (
        <TextField
          id="lost-form-text"
          label="Say why"
          value={text}
          onChange={setText}
          error={error?.fields.lostReasonText}
        />
      )}
      <div className="buttons">
        <button type="submit" className="primary" data-testid="lost-form-submit" disabled={sending}>
          Mark as Lost
        </button>
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
