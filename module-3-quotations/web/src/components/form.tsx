import { useLayoutEffect, useRef, type FormEvent, type ReactNode } from 'react';
import type { ApiError } from '../api/client.js';
import { Refused } from './parts.js';

interface Props {
  /** The start of the test ids of its parts. */
  id: string;
  error: ApiError | null;
  sending: boolean;
  submitLabel: string;
  onSubmit: () => void;
  children?: ReactNode;
  /** Shown with a message that is not about a field. */
  help?: ReactNode;
  /** The way out, beside the button that sends. */
  leave?: ReactNode;
}

/** Fields with the API's answer: beside a field when it is about one, and above them otherwise. */
export function Form(props: Props) {
  const { id, error, sending, submitLabel, onSubmit, children, help, leave } = props;
  const form = useRef<HTMLFormElement>(null);
  useLayoutEffect(() => {
    if (error) form.current?.querySelector<HTMLElement>('[aria-invalid]')?.focus();
  }, [error]);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!sending) onSubmit();
  };
  const isAboutFields = Object.keys(error?.fields ?? {}).length > 0;
  return (
    <form ref={form} onSubmit={submit} noValidate>
      {error && !isAboutFields && <Refused error={error}>{help}</Refused>}
      {children}
      <div className="buttons">
        <button type="submit" className="primary" data-testid={`${id}-submit`} disabled={sending}>
          {submitLabel}
        </button>
        {leave}
      </div>
    </form>
  );
}
