import { useEffect, useEffectEvent, useState } from 'react';
import type { Person, StepTotal } from '../api/types.js';
import { formatTaka } from '../lib/format.js';
import { STEP_LABELS } from '../lib/labels.js';
import type { ListView } from '../lib/list-view.js';
import { SelectField, TextField } from './fields.js';

const PAUSE_MS = 300;

interface StepTotalsProps {
  totals: StepTotal[];
  view: ListView;
  onChange: (change: Partial<ListView>) => void;
}

/** The count and money at each step. Choosing a step filters the list; again shows all. */
export const StepTotals = ({ totals, view, onChange }: StepTotalsProps) => (
  <ul className="totals" aria-label="Step totals">
    {totals.map(({ step, count, total }) => (
      <li key={step}>
        <button
          type="button"
          data-testid={`step-totals-${step}`}
          aria-pressed={view.step === step}
          onClick={() => onChange({ step: view.step === step ? null : step })}
        >
          <span className="step">{STEP_LABELS[step]}</span>{' '}
          <span className="count">{count === 1 ? '1 lead' : `${count} leads`}</span>{' '}
          <span className="money">{formatTaka(total)}</span>
        </button>
      </li>
    ))}
  </ul>
);

/** Sends what is typed after a short pause, and follows the address when that changes by itself. */
function SearchBox({ q, onSearch }: { q: string; onSearch: (q: string) => void }) {
  const [text, setText] = useState(q);
  const [sent, setSent] = useState(q);
  const [seen, setSeen] = useState(q);
  if (q !== seen) {
    setSeen(q);
    if (q !== sent) {
      setText(q);
      setSent(q);
    }
  }
  const send = useEffectEvent(() => {
    setSent(text);
    onSearch(text);
  });
  useEffect(() => {
    if (text === sent) return;
    const timer = setTimeout(send, PAUSE_MS);
    return () => clearTimeout(timer);
  }, [text, sent]);
  return (
    <TextField
      id="lead-filters-search"
      label="Search name or phone"
      type="search"
      value={text}
      onChange={setText}
    />
  );
}

interface LeadFiltersProps {
  view: ListView;
  /** `typing` replaces the present entry of the browser's history. */
  onChange: (change: Partial<ListView>, typing?: boolean) => void;
  /** Given only to the owner. */
  salespeople?: Person[] | undefined;
}

export const LeadFilters = ({ view, onChange, salespeople }: LeadFiltersProps) => (
  <div className="filters">
    <SearchBox q={view.q} onSearch={(q) => onChange({ q }, true)} />
    {salespeople && (
      <SelectField
        id="lead-filters-salesperson"
        label="Salesperson"
        empty="Everyone"
        choices={salespeople.map(({ id, name }) => ({ value: id, label: name }))}
        value={view.salespersonId ?? ''}
        onChange={(id) => onChange({ salespersonId: id || null })}
      />
    )}
    <label className="check">
      <input
        type="checkbox"
        data-testid="lead-filters-waiting"
        checked={view.waiting}
        onChange={(event) => onChange({ waiting: event.target.checked })}
      />
      Waiting only
    </label>
  </div>
);
