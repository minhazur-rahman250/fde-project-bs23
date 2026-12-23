import { useLayoutEffect, useRef, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { ApiError } from '../api/client.js';
import type { Lead, Person, Source } from '../api/types.js';
import { readAmount } from '../lib/format.js';
import { choicesOf, SOURCE_LABELS } from '../lib/labels.js';
import { SelectField, TextArea, TextField } from './fields.js';
import { ErrorMessage } from './parts.js';

/** What is typed in the form, always as text. */
export interface LeadDraft {
  name: string;
  phone: string;
  source: string;
  note: string;
  amount: string;
  salespersonId: string;
}

export const EMPTY_DRAFT: LeadDraft = {
  name: '',
  phone: '',
  source: '',
  note: '',
  amount: '',
  salespersonId: '',
};

export const draftOf = (lead: Lead): LeadDraft => ({
  name: lead.name,
  phone: lead.phone,
  source: lead.source,
  note: lead.note ?? '',
  amount: String(lead.amount),
  salespersonId: lead.salesperson.id,
});

/**
 * The typed values as the API takes them. A source that was not chosen, or an amount that is not a
 * number, is sent as it is, because the API has the words for what is wrong.
 */
export const detailsOf = ({ name, phone, source, note, amount }: LeadDraft) => ({
  name,
  phone,
  source: source as Source,
  note,
  amount: readAmount(amount) as number,
});

interface Props {
  draft: LeadDraft;
  onChange: (draft: LeadDraft) => void;
  onSubmit: () => void;
  error: ApiError | null;
  sending: boolean;
  submitLabel: string;
  /** Where Cancel goes. */
  backTo: string;
  /** Given only when the owner chooses a salesperson. */
  salespeople?: Person[] | undefined;
  /** Shown with a message that is not about a field. */
  help?: ReactNode;
}

export function LeadForm(props: Props) {
  const { draft, onChange, onSubmit, error, sending, submitLabel, backTo, salespeople, help } =
    props;
  const form = useRef<HTMLFormElement>(null);
  useLayoutEffect(() => {
    if (error) form.current?.querySelector<HTMLElement>('[aria-invalid]')?.focus();
  }, [error]);

  const fields = error?.fields ?? {};
  const isAboutFields = Object.keys(fields).length > 0;
  const field = (name: keyof LeadDraft) => ({
    value: draft[name],
    error: fields[name],
    onChange: (value: string) => onChange({ ...draft, [name]: value }),
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!sending) onSubmit();
  };

  return (
    <form ref={form} className="card" onSubmit={submit} noValidate>
      {error && !isAboutFields && (
        <ErrorMessage>
          <p>{error.message}</p>
          {help}
        </ErrorMessage>
      )}
      <TextField id="lead-form-name" label="Customer's name" {...field('name')} />
      <TextField
        id="lead-form-phone"
        label="Phone"
        type="tel"
        hint="A Bangladesh mobile number, such as 01711-000000"
        help={error?.leadId && <Link to={`/leads/${error.leadId}`}>Open that lead</Link>}
        {...field('phone')}
      />
      <SelectField
        id="lead-form-source"
        label="Source"
        empty="Choose a source"
        choices={choicesOf(SOURCE_LABELS)}
        {...field('source')}
      />
      <TextArea id="lead-form-note" label="Note (optional)" {...field('note')} />
      <TextField
        id="lead-form-amount"
        label="Expected amount (৳)"
        inputMode="numeric"
        hint="Whole taka, such as 1,40,000"
        {...field('amount')}
      />
      {salespeople && (
        <SelectField
          id="lead-form-salesperson"
          label="Salesperson"
          empty="Choose a salesperson"
          choices={salespeople.map(({ id, name }) => ({ value: id, label: name }))}
          {...field('salespersonId')}
        />
      )}
      <div className="buttons">
        <button type="submit" className="primary" data-testid="lead-form-submit" disabled={sending}>
          {submitLabel}
        </button>
        <Link to={backTo} className="button">
          Cancel
        </Link>
      </div>
    </form>
  );
}
