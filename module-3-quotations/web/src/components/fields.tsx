import type { ReactNode } from 'react';
import type { FieldCode } from '../api/types.js';
import { useWords } from '../words/words.js';

interface FieldProps {
  /** Also the control's id, so it is used once on a page. */
  id: string;
  label: string;
  /** Which of several alike fields it is; only screen readers need to hear it. */
  of?: string | undefined;
  value: string;
  onChange: (value: string) => void;
  error?: FieldCode | undefined;
  hint?: string | undefined;
}

interface TextProps extends FieldProps {
  type?: 'text' | 'email' | 'password' | 'tel' | 'search';
  inputMode?: 'numeric';
  autoComplete?: string;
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
  const { id, label, of, hint, error } = field;
  const { t } = useWords();
  return (
    <div className="field">
      <label htmlFor={id}>
        {label}
        {of && <span className="unseen">: {of}</span>}
      </label>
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
  const { value, onChange, type = 'text', inputMode, autoComplete = 'off' } = props;
  return (
    <Field field={props}>
      <input
        {...attributes(props)}
        type={type}
        inputMode={inputMode}
        autoComplete={autoComplete}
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
