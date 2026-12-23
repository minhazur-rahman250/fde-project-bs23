import type { ComponentProps, ReactNode } from 'react';
import { Link } from 'react-router';
import { asFailure } from '../api/client';
import type { RequestStatus } from '../api/types';
import { count, STATUS_WORDS } from '../format/words';
import { pageCount } from '../lists/view';
import styles from './parts.module.css';

interface ButtonProps extends ComponentProps<'button'> {
  kind?: 'main' | 'plain';
  busy?: boolean;
}

/** A busy button keeps the focus and says so; what it starts ignores a second press (ERR-7). */
export function Button({ kind = 'plain', busy, children, ...rest }: ButtonProps) {
  return (
    <button type="button" {...rest} className={styles[kind]} aria-disabled={busy || undefined}>
      {busy ? 'Sending...' : children}
    </button>
  );
}

/** A message about an action, beside the button that was pressed (ERR-4). */
export const Problem = ({ children }: { children: string }) => (
  <p role="alert" className={styles.problem}>
    {children}
  </p>
);

interface SubmitProps {
  busy: boolean;
  message: string;
  children: string;
  onCancel?: () => void;
}

export const Submit = ({ busy, message, children, onCancel }: SubmitProps) => (
  <div className={styles.submit}>
    {message && <Problem>{message}</Problem>}
    <Button type="submit" kind="main" busy={busy}>
      {children}
    </Button>
    {onCancel && <Button onClick={onCancel}>Close</Button>}
  </div>
);

export const Loading = () => <p role="status">Loading...</p>;

/** What a page shows when its data could not be read (ERR-5, ERR-6). */
export function Failure({
  error,
  onRetry,
  back,
}: {
  error: unknown;
  onRetry: () => void;
  back?: { to: string; label: string };
}) {
  const { status, message, fields } = asFailure(error);
  const problems = Object.values(fields);
  if (status === 404 && back) {
    return (
      <div className={styles.empty}>
        <Problem>This record was not found.</Problem>
        <Link to={back.to}>{back.label}</Link>
      </div>
    );
  }
  return (
    <div className={styles.empty}>
      <Problem>{problems.length > 0 ? problems.join(' ') : message}</Problem>
      {problems.length === 0 && <Button onClick={onRetry}>Try again</Button>}
    </div>
  );
}

export const EmptyMessage = ({ children }: { children: ReactNode }) => (
  <div className={styles.empty}>{children}</div>
);

export const StatusLabel = ({ status }: { status: RequestStatus }) => (
  <span className={`${styles.status} ${styles[status]}`}>{STATUS_WORDS[status]}</span>
);

interface PagerProps {
  page: number;
  total: number;
  /** What is counted, for example "request". */
  unit: string;
  onPage: (page: number) => void;
}

export function Pager({ page, total, unit, onPage }: PagerProps) {
  const pages = pageCount(total);
  return (
    <nav aria-label="Pages" className={styles.pager}>
      <Button disabled={page <= 1} onClick={() => onPage(page - 1)}>
        Previous
      </Button>
      <p>
        Page {page} of {pages} ({count(total, unit)})
      </p>
      <Button disabled={page >= pages} onClick={() => onPage(page + 1)}>
        Next
      </Button>
    </nav>
  );
}

/** A table on a desktop; on a phone each row becomes a block with its labels (UX-1). */
export function Table({
  caption,
  columns,
  children,
}: {
  caption: string;
  columns: string[];
  children: ReactNode;
}) {
  return (
    <table className={styles.table}>
      <caption>{caption}</caption>
      <thead>
        <tr>
          {columns.map((column) => (
            <th key={column} scope="col">
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  );
}

export const Cell = ({ label, children }: { label: string; children: ReactNode }) => (
  <td data-label={label}>
    <div>{children}</div>
  </td>
);
