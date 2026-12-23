import type { ReactNode } from 'react';

interface FieldProps {
  /** Also the control's id, so it is used once on a page. */
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string | undefined;
  hint?: string;
  /** Shown after the error, such as a link that helps. */
  help?: ReactNode;
}

interface TextProps extends FieldProps {
  type?: 'text' | 'email' | 'password' | 'tel' | 'search';
  inputMode?: 'numeric' | 'tel';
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
  const { id, label, hint, error, help } = field;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {hint && (
        <p className="hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {children}
      {error && (
        <p className="field-error" id={`${id}-error`}>
          {error} {help}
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

interface SelectProps extends FieldProps {
  /** The first choice, which stands for nothing chosen. */
  empty: string;
  choices: readonly { value: string; label: string }[];
}

export function SelectField(props: SelectProps) {
  const { value, onChange, empty, choices } = props;
  return (
    <Field field={props}>
      <select
        {...attributes(props)}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">{empty}</option>
        {choices.map((choice) => (
          <option key={choice.value} value={choice.value}>
            {choice.label}
          </option>
        ))}
      </select>
    </Field>
  );
}
