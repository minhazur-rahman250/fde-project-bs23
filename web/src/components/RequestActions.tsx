import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState, type KeyboardEvent } from 'react';
import { act, type ActionEffects } from '../api/actions';
import { answer, api } from '../api/client';
import type { LeaveRequest } from '../api/types';
import { formatRange } from '../format/dates';
import { useUser } from '../session/session';
import { useAnnounce } from './notice';
import { Button, Problem } from './parts';
import styles from './RequestActions.module.css';
import { useSending } from './useSending';

function saveFile(file: Blob, name: string): void {
  const address = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = address;
  link.download = name;
  link.click();
  // The browser needs the address a little longer to start saving.
  setTimeout(() => URL.revokeObjectURL(address), 60_000);
}

function LetterButton({ request, period }: { request: LeaveRequest; period: string }) {
  const { busy, send, message } = useSending([]);
  const { id } = request;
  const download = () =>
    void send(
      () =>
        answer<Blob>(
          api.GET('/leave-requests/{id}/letter', { params: { path: { id } }, parseAs: 'blob' }),
        ),
      (file) => saveFile(file, `leave-letter-${id}.pdf`),
    );
  return (
    <>
      <Button busy={busy} onClick={download} aria-label={`Download letter, ${period}`}>
        Download letter
      </Button>
      {message && <Problem>{message}</Problem>}
    </>
  );
}

interface CancelProps {
  period: string;
  busy: boolean;
  onYes: () => void;
}

const focusWhenShown = (button: HTMLButtonElement | null) => button?.focus();

/** Asks in the same place before cancelling (REQ-2). */
function CancelRequest({ period, busy, onYes }: CancelProps) {
  const [asking, setAsking] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const close = () => {
    setAsking(false);
    // The button is on the screen again only after this change is drawn.
    setTimeout(() => opener.current?.focus());
  };
  const closeOnEscape = (event: KeyboardEvent) => {
    if (event.key === 'Escape') close();
  };

  if (!asking) {
    return (
      <Button ref={opener} onClick={() => setAsking(true)} aria-label={`Cancel request, ${period}`}>
        Cancel request
      </Button>
    );
  }
  return (
    <div role="group" aria-label={`Cancel this request? ${period}`} className={styles.question}>
      <p>Cancel this request?</p>
      <Button busy={busy} onClick={onYes} onKeyDown={closeOnEscape}>
        Yes
      </Button>
      <Button ref={focusWhenShown} onClick={close} onKeyDown={closeOnEscape}>
        No
      </Button>
    </div>
  );
}

/** What a person can do with a request: cancel their own pending one, download a letter. */
export function RequestActions({ request, ...effects }: { request: LeaveRequest } & ActionEffects) {
  const user = useUser();
  const announce = useAnnounce();
  const queries = useQueryClient();
  const place = useRef<HTMLDivElement>(null);
  const { busy, send, message } = useSending([]);
  const { id, status } = request;
  const period = formatRange(request.start_date, request.end_date);

  const cancel = () =>
    void send(
      () => act(id, api.POST('/leave-requests/{id}/cancel', { params: { path: { id } } }), effects),
      (cancelled) => {
        effects.onChanged(cancelled);
        announce('Request cancelled.');
        place.current?.focus();
        void queries.invalidateQueries({ queryKey: ['balances'] });
      },
    );

  return (
    <div ref={place} tabIndex={-1} className={styles.actions}>
      {status === 'pending' && request.employee.id === user.id && (
        <CancelRequest period={period} busy={busy} onYes={cancel} />
      )}
      {status === 'approved' && <LetterButton request={request} period={period} />}
      {message && <Problem>{message}</Problem>}
    </div>
  );
}
