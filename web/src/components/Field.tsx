import { useId, type ReactNode } from 'react';
import { formatPicked, isPicked } from '../format/dates';
import styles from './Field.module.css';

interface FieldProps {
  label: string;
  name: string;
  error?: string;
  hint?: string;
}

interface InputProps {
  id: string;
  name: string;
  'aria-invalid': boolean;
  'aria-describedby': string | undefined;
}

/** A label, the input, and the hint and message tied to it (UX-3). */
function Field({
  label,
  name,
  error,
  hint,
  children,
}: FieldProps & { children: (input: InputProps) => ReactNode }) {
  const id = useId();
  const notes = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ');
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      {children({
        id,
        name,
        'aria-invalid': Boolean(error),
        'aria-describedby': notes || undefined,
      })}
      {error && (
        <p id={`${id}-error`} className={styles.error}>
          {error}
        </p>
      )}
      {hint && (
        <p id={`${id}-hint`} className={styles.hint}>
          {hint}
        </p>
      )}
    </div>
  );
}

interface ValueProps extends FieldProps {
  value: string;
  onChange: (value: string) => void;
}

interface TextProps extends ValueProps {
  type?: 'text' | 'email' | 'password' | 'search';
  numeric?: boolean;
  autoComplete?: string;
}

export function TextField({ value, onChange, type, numeric, autoComplete, ...field }: TextProps) {
  return (
    <Field {...field}>
      {(input) => (
        <input
          {...input}
          type={type ?? 'text'}
          inputMode={numeric ? 'numeric' : undefined}
          autoComplete={autoComplete ?? 'off'}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </Field>
  );
}

export function LongTextField({ value, onChange, ...field }: ValueProps) {
  return (
    <Field {...field}>
      {(input) => (
        <textarea
          {...input}
          rows={3}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </Field>
  );
}

export interface Choice {
  value: string | number;
  label: string;
}

/** `empty` is the text of the choice with no value; without it there is none. */
export function SelectField({
  value,
  onChange,
  choices,
  empty,
  ...field
}: ValueProps & { choices: Choice[]; empty?: string }) {
  return (
    <Field {...field}>
      {(input) => (
        <select {...input} value={value} onChange={(event) => onChange(event.target.value)}>
          {empty !== undefined && <option value="">{empty}</option>}
          {choices.map((choice) => (
            <option key={choice.value} value={choice.value}>
              {choice.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}

/** The device's own date picker, with the picked date repeated in words (APP-8). */
export function DateField({ value, onChange, ...field }: ValueProps) {
  return (
    <Field {...field} hint={isPicked(value) ? formatPicked(value) : field.hint}>
      {(input) => (
        <input
          {...input}
          type="date"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </Field>
  );
}
