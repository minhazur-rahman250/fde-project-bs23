import type { ReactNode } from 'react';
import type { FieldCode } from '../api/types.js';
import { useWords } from '../words/words.js';

interface FieldProps {
  /** Also the control's id, so it is used once on a page. */
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: FieldCode | undefined;
  hint?: string | undefined;
}

interface TextProps extends FieldProps {
  type?: 'text' | 'email' | 'password' | 'tel' | 'search' | 'date' | 'time';
  inputMode?: 'numeric';
  autoComplete?: string;
  min?: string;
  max?: string;
}

/** Ties a control to its hint and error, so that a screen reader reads them together. */
const attributes = ({ id, error, hint }: FieldProps) => ({
  id,
  'data-testid': id,
  'aria-invalid': error ? true : undefined,
  'aria-describedby':
    [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined,
});

function Field({ field, children }: { field: FieldProps; children: ReactNode }) {
  const { id, label, hint, error } = field;
  const { t } = useWords();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && (
        <p className="hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {error && (
        <p className="field-error" id={`${id}-error`}>
          {t(`field.${error}`)}
        </p>
      )}
    </div>
  );
}

export function TextField(props: TextProps) {
  const { value, onChange, type = 'text', inputMode, autoComplete = 'off', min, max } = props;
  return (
    <Field field={props}>
      <input
        {...attributes(props)}
        type={type}
        inputMode={inputMode}
        autoComplete={autoComplete}
        min={min}
        max={max}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </Field>
  );
}

export function TextArea(props: FieldProps) {
  const { value, onChange } = props;
  return (
    <Field field={props}>
      <textarea
        {...attributes(props)}
        rows={3}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </Field>
  );
}

interface SelectProps extends FieldProps {
  /** The first choice, which stands for nothing chosen. */
  empty: string;
  people: readonly { id: string; name: string }[];
}

/** A choice of one person. */
export function PersonField(props: SelectProps) {
  const { value, onChange, empty, people } = props;
  return (
    <Field field={props}>
      <select
        {...attributes(props)}
        value={people.some(({ id }) => id === value) ? value : ''}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">{empty}</option>
        {people.map(({ id, name }) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
    </Field>
  );
}
