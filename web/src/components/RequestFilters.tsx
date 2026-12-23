import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { leaveTypesQuery } from '../api/queries';
import type { RequestSort, RequestStatus } from '../api/types';
import { isPicked } from '../format/dates';
import { STATUS_WORDS } from '../format/words';
import { SORT_WORDS, type ListView } from '../lists/view';
import { DateField, SelectField } from './Field';
import styles from './RequestFilters.module.css';

const choicesOf = (words: Record<string, string>) =>
  Object.entries(words).map(([value, label]) => ({ value, label }));

interface FilterDateProps {
  label: string;
  name: string;
  value: string;
  onPick: (date: string) => void;
}

/** Filters only by a complete date, or by none; a half-typed year waits. */
function FilterDate({ value, onPick, ...field }: FilterDateProps) {
  const [typing, setTyping] = useState<string | null>(null);
  const change = (date: string) => {
    const complete = date === '' || isPicked(date);
    setTyping(complete ? null : date);
    if (complete) onPick(date);
  };
  return <DateField {...field} value={typing ?? value} onChange={change} />;
}

interface RequestFiltersProps {
  view: ListView;
  onChange: (change: Partial<ListView>) => void;
}

export function RequestFilters({ view, onChange }: RequestFiltersProps) {
  const types = useQuery(leaveTypesQuery());
  return (
    <div role="group" aria-label="Filters" className={styles.filters}>
      <SelectField
        label="Status"
        name="status"
        empty="All"
        choices={choicesOf(STATUS_WORDS)}
        value={view.status}
        onChange={(status) => onChange({ status: status as RequestStatus | '' })}
      />
      <SelectField
        label="Leave type"
        name="type"
        empty="All"
        choices={(types.data ?? []).map((type) => ({ value: type.id, label: type.name }))}
        value={String(view.leaveType ?? '')}
        onChange={(type) => onChange({ leaveType: type ? Number(type) : null })}
      />
      <FilterDate
        label="From"
        name="from"
        value={view.from}
        onPick={(from) => onChange({ from })}
      />
      <FilterDate label="To" name="to" value={view.to} onPick={(to) => onChange({ to })} />
      <SelectField
        label="Sort by"
        name="sort"
        choices={choicesOf(SORT_WORDS)}
        value={view.sort}
        onChange={(sort) => onChange({ sort: sort as RequestSort })}
      />
    </div>
  );
}
