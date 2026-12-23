import { useEffect, useRef, useState } from 'react';
import { asFailure, type ApiFailure } from '../api/client';

interface Problems {
  fields: Record<string, string>;
  message: string;
}

const NONE: Problems = { fields: {}, message: '' };

/** Messages for fields the screen does not show join the form's own message (ERR-2). */
function problemsOf({ message, fields }: ApiFailure, shown: readonly string[]): Problems {
  const all = Object.entries(fields);
  const elsewhere = all.filter(([field]) => !shown.includes(field)).map(([, text]) => text);
  return {
    fields: Object.fromEntries(all.filter(([field]) => shown.includes(field))),
    message: all.length > 0 ? elsewhere.join(' ') : message,
  };
}

/** Sends one thing at a time and keeps what went wrong, for a form with these fields. */
export function useSending(shown: readonly string[]) {
  const [busy, setBusy] = useState(false);
  const [problems, setProblems] = useState(NONE);
  const [failures, setFailures] = useState(0);
  const sending = useRef(false);
  const form = useRef<HTMLFormElement>(null);

  // After a refusal the first wrong field gets the focus; correcting a field moves nothing.
  useEffect(() => {
    form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [failures]);

  async function send<T>(action: () => Promise<T>, done: (value: T) => void): Promise<void> {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setProblems(NONE);
    try {
      done(await action());
    } catch (error) {
      setProblems(problemsOf(asFailure(error), shown));
      setFailures((n) => n + 1);
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  const clear = (field: string) =>
    setProblems((now) => {
      if (!(field in now.fields)) return now;
      const others = Object.entries(now.fields).filter(([name]) => name !== field);
      return { ...now, fields: Object.fromEntries(others) };
    });

  return { form, busy, send, clear, errors: problems.fields, message: problems.message };
}

/** Leaves out empty text, so the API answers that the field is missing. */
export function filled<T extends object>(values: T): T {
  return Object.fromEntries(Object.entries(values).filter(([, value]) => value !== '')) as T;
}
