import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { GONE } from '../api/actions';
import { approvalsQuery } from '../api/queries';
import type { LeaveRequest } from '../api/types';
import { ApprovalRow } from '../components/ApprovalRow';
import { useAnnounce } from '../components/notice';
import { Page } from '../components/Page';
import { EmptyMessage, Failure, Loading, Pager } from '../components/parts';
import { usePageInRange } from '../components/usePageInRange';
import { formatRange } from '../format/dates';
import { STATUS_WORDS } from '../format/words';
import { readView } from '../lists/view';
import { useUser } from '../session/session';
import styles from './ApprovalsPage.module.css';

/** The empty message; after the last decision it gets the focus (DEC-3). */
function NothingHere({ all, focus }: { all: boolean; focus: boolean }) {
  const { role } = useUser();
  const place = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (focus) place.current?.focus();
  }, [focus]);
  const who = role === 'hr_officer' ? 'line managers apply' : 'your team applies';
  return (
    <EmptyMessage>
      <p ref={place} tabIndex={-1}>
        {all
          ? `No requests yet. Requests appear here when ${who}.`
          : 'No requests are waiting for you.'}
      </p>
    </EmptyMessage>
  );
}

/** The pending request after this one, or else the one before it. */
function nextPending(items: LeaveRequest[], id: number): number | null {
  const index = items.findIndex((item) => item.id === id);
  const others = [...items.slice(index + 1), ...items.slice(0, index).reverse()];
  return others.find((item) => item.status === 'pending')?.id ?? null;
}

function Queue({ all }: { all: boolean }) {
  const [address, setAddress] = useSearchParams();
  const { page } = readView(address);
  const queries = useQueryClient();
  const announce = useAnnounce();
  const query = approvalsQuery(all ? undefined : 'pending', page);
  const list = useQuery(query);
  const headings = useRef(new Map<number, HTMLHeadingElement>());
  const [decided, setDecided] = useState(false);

  const open = (next: number, replace = false) => {
    const view: Record<string, string> = all ? { view: 'all' } : {};
    setAddress(next === 1 ? view : { ...view, page: String(next) }, { replace });
  };
  const beyond = usePageInRange(page, list.data, (last) => open(last, true));

  const replace = (request: LeaveRequest) =>
    queries.setQueryData(
      query.queryKey,
      (now) =>
        now && {
          ...now,
          items: now.items.map((item) => (item.id === request.id ? request : item)),
        },
    );
  const onDecided = (request: LeaveRequest) => {
    const next = nextPending(list.data?.items ?? [], request.id);
    if (all) replace(request);
    else {
      queries.setQueryData(
        query.queryKey,
        (now) =>
          now && {
            ...now,
            items: now.items.filter((item) => item.id !== request.id),
            total: now.total - 1,
          },
      );
    }
    const period = formatRange(request.start_date, request.end_date);
    announce(`${STATUS_WORDS[request.status]}: ${request.employee.name}, ${period}.`);
    setDecided(true);
    if (next !== null) headings.current.get(next)?.focus();
    void queries.invalidateQueries();
  };
  const onGone = () => {
    announce(GONE);
    void queries.invalidateQueries({ queryKey: ['approvals'] });
  };

  if (list.isPending || beyond) return <Loading />;
  if (list.isError) return <Failure error={list.error} onRetry={() => void list.refetch()} />;
  if (list.data.total === 0) return <NothingHere all={all} focus={decided} />;
  return (
    <>
      <ul>
        {list.data.items.map((request) => (
          <ApprovalRow
            key={request.id}
            request={request}
            headingRef={(heading) => {
              if (heading) headings.current.set(request.id, heading);
              return () => void headings.current.delete(request.id);
            }}
            onDecided={onDecided}
            onChanged={replace}
            onGone={onGone}
          />
        ))}
      </ul>
      <Pager page={page} total={list.data.total} unit="request" onPage={open} />
    </>
  );
}

export function ApprovalsPage() {
  const [address] = useSearchParams();
  const all = address.get('view') === 'all';
  const current = (on: boolean) => (on ? 'page' : undefined);
  return (
    <Page title="Approvals">
      <nav aria-label="Requests to show" className={styles.views}>
        <Link to="/approvals" aria-current={current(!all)} className={all ? '' : styles.on}>
          Pending
        </Link>
        <Link to="/approvals?view=all" aria-current={current(all)} className={all ? styles.on : ''}>
          All
        </Link>
      </nav>
      <Queue key={String(all)} all={all} />
    </Page>
  );
}
