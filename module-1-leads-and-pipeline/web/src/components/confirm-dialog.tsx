import { useLayoutEffect, useRef } from 'react';

interface Props {
  question: string;
  confirmLabel: string;
  sending: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Asks once before something that cannot be undone. The browser keeps the keyboard inside. */
export function ConfirmDialog({ question, confirmLabel, sending, onConfirm, onCancel }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  // Closed before it leaves the page, so that the keyboard returns to the button that opened it.
  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  return (
    <dialog ref={dialog} aria-labelledby="confirm-question" onCancel={onCancel}>
      <p id="confirm-question">{question}</p>
      <div className="buttons">
        <button
          type="button"
          className="primary"
          data-testid="confirm-dialog-confirm"
          disabled={sending}
          onClick={onConfirm}
        >
          {confirmLabel}
        </button>
        <button type="button" data-testid="confirm-dialog-cancel" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </dialog>
  );
}
