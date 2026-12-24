import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { Link } from 'react-router';
import { ApiError } from '../api/client.js';
import type { QuotationStatus, Stage } from '../api/types.js';
import type { TextKey } from '../words/en.js';
import { useWords } from '../words/words.js';
import { BackIcon } from './icons.js';

/** The heading of a page. It names the browser tab and receives the keyboard on a new page. */
export function PageHeading({ children }: { children: string }) {
  const { t } = useWords();
  const heading = useRef<HTMLHeadingElement>(null);
  // Before the page is drawn: later, it could take the keyboard from someone who already types.
  useLayoutEffect(() => heading.current?.focus(), []);
  return (
    <>
      <title>{`${children} - ${t('app')}`}</title>
      <h1 ref={heading} tabIndex={-1}>
        {children}
      </h1>
    </>
  );
}

export const BackLink = ({ to, text }: { to: string; text: TextKey }) => (
  <Link to={to} className="back">
    <BackIcon /> {useWords().t(text)}
  </Link>
);

export const ErrorMessage = ({ children }: { children: ReactNode }) => (
  <div className="message error" role="alert">
    {children}
  </div>
);

export const Loading = () => (
  <p className="loading" role="status">
    {useWords().t('loading')}
  </p>
);

/** Something could not be loaded: a way back when it does not exist, or a way to try again. */
export function LoadProblem({ error, retry }: { error: Error; retry: () => unknown }) {
  const { t } = useWords();
  const isMissing = error instanceof ApiError && error.status === 404;
  return (
    <ErrorMessage>
      <p>{t(error instanceof ApiError ? error.text : 'fault')}</p>
      {isMissing ? (
        <Link to="/">{t('toStart')}</Link>
      ) : (
        <button type="button" data-testid="load-problem-retry" onClick={() => void retry()}>
          {t('tryAgain')}
        </button>
      )}
    </ErrorMessage>
  );
}

export function Refused({ error, children }: { error: ApiError; children?: ReactNode }) {
  return (
    <ErrorMessage>
      <p>{useWords().t(error.text)}</p>
      {children}
    </ErrorMessage>
  );
}

/** A state as a word on its colour. */
export const Mark = ({ state }: { state: MarkState }) => (
  <span className="mark" data-state={state}>
    {useWords().t(state)}
  </span>
);
export type MarkState = Stage | QuotationStatus | 'offList' | 'twoStepOn' | 'twoStepOff';

interface PaginationProps {
  page: number;
  total: number;
  pageSize: number;
  onChange: (page: number) => void;
}

/** Shown only when there is more than one page. */
export function Pagination({ page, total, pageSize, onChange }: PaginationProps) {
  const { t, number } = useWords();
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages === 1 && page === 1) return null;
  return (
    <nav className="pagination" aria-label={t('pages')}>
      <button
        type="button"
        data-testid="pagination-previous"
        disabled={page <= 1}
        onClick={() => onChange(Math.min(page - 1, pages))}
      >
        {t('previous')}
      </button>
      <span>{t('pageOf', { page: number(page), pages: number(pages) })}</span>
      <button
        type="button"
        data-testid="pagination-next"
        disabled={page >= pages}
        onClick={() => onChange(page + 1)}
      >
        {t('next')}
      </button>
    </nav>
  );
}

export const PhoneLink = ({ name, phone }: { name: string; phone: string }) => (
  <a
    className="phone"
    href={`tel:${phone}`}
    aria-label={`${useWords().t('phoneTo', { name })}, ${phone}`}
  >
    {phone}
  </a>
);
