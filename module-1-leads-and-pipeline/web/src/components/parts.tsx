import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { Link } from 'react-router';
import { ApiError } from '../api/client.js';
import type { Step } from '../api/types.js';
import { STEP_LABELS } from '../lib/labels.js';
import { BackIcon } from './icons.js';

/** The heading of a page. It names the browser tab and receives the keyboard on a new page. */
export function PageHeading({ children }: { children: string }) {
  const heading = useRef<HTMLHeadingElement>(null);
  // Before the page is drawn: later, it could take the keyboard from someone who already types.
  useLayoutEffect(() => heading.current?.focus(), []);
  return (
    <>
      <title>{`${children} - Leads and Pipeline`}</title>
      <h1 ref={heading} tabIndex={-1}>
        {children}
      </h1>
    </>
  );
}

export const BackLink = ({ to, children }: { to: string; children: string }) => (
  <Link to={to} className="back">
    <BackIcon /> {children}
  </Link>
);

export const ErrorMessage = ({ children }: { children: ReactNode }) => (
  <div className="message error" role="alert">
    {children}
  </div>
);

export const Loading = () => (
  <p className="loading" role="status">
    Loading…
  </p>
);

export const StepMark = ({ step }: { step: Step }) => (
  <span className="mark" data-step={step}>
    {STEP_LABELS[step]}
  </span>
);

export const WaitingMark = () => <span className="mark waiting">Waiting</span>;

/** Something could not be loaded: a way back when it does not exist, or a way to try again. */
export function LoadProblem({ error, retry }: { error: Error; retry: () => unknown }) {
  const isMissing = error instanceof ApiError && error.status === 404;
  return (
    <ErrorMessage>
      <p>{error.message}</p>
      {isMissing ? (
        <Link to="/">Go to the leads</Link>
      ) : (
        <button type="button" onClick={() => void retry()}>
          Try again
        </button>
      )}
    </ErrorMessage>
  );
}
