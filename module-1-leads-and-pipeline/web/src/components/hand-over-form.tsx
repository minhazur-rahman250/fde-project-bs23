import { useState, type FormEvent } from 'react';
import type { ApiError } from '../api/client.js';
import type { Lead, Person } from '../api/types.js';
import { SelectField } from './fields.js';

interface Props {
  lead: Lead;
  salespeople: Person[];
  onHandOver: (salespersonId: string) => void;
  error: ApiError | null;
  sending: boolean;
}

/** Shown only to the owner, on an open lead. */
export function HandOverForm({ lead, salespeople, onHandOver, error, sending }: Props) {
  const [chosen, setChosen] = useState('');
  const others = salespeople.filter(({ id }) => id !== lead.salesperson.id);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onHandOver(chosen);
  };
  return (
    <section className="card" aria-labelledby="hand-over-heading">
      <h2 id="hand-over-heading">Hand over</h2>
      <form onSubmit={submit} noValidate>
        <SelectField
          id="hand-over-salesperson"
          label="Give this lead to"
          empty="Choose a salesperson"
          choices={others.map(({ id, name }) => ({ value: id, label: name }))}
          value={others.some(({ id }) => id === chosen) ? chosen : ''}
          onChange={setChosen}
          error={error?.fields.salespersonId}
        />
        <button type="submit" data-testid="hand-over-submit" disabled={sending}>
          Give lead
        </button>
      </form>
    </section>
  );
}
