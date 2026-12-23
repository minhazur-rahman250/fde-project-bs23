import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { GONE } from '../api/actions';
import { requestsQuery } from '../api/queries';
import type { LeaveRequest } from '../api/types';
import { NameSearch } from '../components/NameSearch';
import { useAnnounce } from '../components/notice';
import { Page, Panel } from '../components/Page';
import {
  Button,
  Cell,
  EmptyMessage,
  Failure,
  Loading,
  Pager,
  StatusLabel,
  Table,
} from '../components/parts';
import { RequestActions } from '../components/RequestActions';
import { RequestFilters } from '../components/RequestFilters';
import { usePageInRange } from '../components/usePageInRange';
import { formatRange } from '../format/dates';
import { DEFAULT_VIEW, isFiltered, readView, writeView, type ListView } from '../lists/view';

function Row({ request, mine }: { request: LeaveRequest; mine: boolean }) {
  const queries = useQueryClient();
  const announce = useAnnounce();
  // The row keeps its place and shows what the request is now (REQ-3).
  const [current, setCurrent] = useState(request);
  const [seen, setSeen] = useState(request);
  if (seen !== request) {
    setSeen(request);
    setCurrent(request);
  }
  const gone = () => {
    announce(GONE);
    void queries.invalidateQueries({ queryKey: ['requests'] });
  };
  return (
    <tr>
      {!mine && <Cell label="Employee">{current.employee.name}</Cell>}
      <Cell label="Dates">
        <Link to={`/requests/${current.id}`}>
          {formatRange(current.start_date, current.end_date)}
        </Link>
      </Cell>
      <Cell label="Leave type">{current.leave_type.name}</Cell>
      <Cell label="Working days">{current.working_days}</Cell>
      <Cell label="Status">
        <StatusLabel status={current.status} />
        {current.decision?.comment && (
          <p className="saved-text">
            {current.decision.decider.name}: {current.decision.comment}
          </p>
        )}
      </Cell>
      <Cell label="Actions">
        <RequestActions request={current} onChanged={setCurrent} onGone={gone} />
      </Cell>
    </tr>
  );
}

const COLUMNS = ['Dates', 'Leave type', 'Working days', 'Status', 'Actions'];

function RequestList({
  mine,
  name,
  onClear,
}: {
  mine: boolean;
  name: string;
  onClear: () => void;
}) {
  const [address, setAddress] = useSearchParams();
  const view = readView(address);
  const open = (next: ListView, replace = false) => void setAddress(writeView(next), { replace });
  const list = useQuery(requestsQuery({ view, mine, name }));
  const beyond = usePageInRange(view.page, list.data, (page) => open({ ...view, page }, true));

  const filtered = isFiltered(view) || name !== '';
  const clear = () => {
    open({ ...DEFAULT_VIEW, sort: view.sort });
    onClear();
  };
  return (
    <>
      <RequestFilters view={view} onChange={(change) => open({ ...view, ...change, page: 1 })} />
      {(list.isPending || beyond) && <Loading />}
      {list.isError && <Failure error={list.error} onRetry={() => void list.refetch()} />}
      {list.data?.total === 0 && (
        <EmptyMessage>
          {filtered && (
            <>
              <p>No requests match these filters.</p>
              <Button onClick={clear}>Clear filters</Button>
            </>
          )}
          {!filtered && mine && (
            <p>
              No requests yet. <Link to="/apply">Apply for leave</Link>.
            </p>
          )}
          {!filtered && !mine && <p>No requests yet. Requests appear here when employees apply.</p>}
        </EmptyMessage>
      )}
      {list.data && list.data.items.length > 0 && (
        <>
          <Table caption="Leave requests" columns={mine ? COLUMNS : ['Employee', ...COLUMNS]}>
            {list.data.items.map((request) => (
              <Row key={request.id} request={request} mine={mine} />
            ))}
          </Table>
          <Pager
            page={view.page}
            total={list.data.total}
            unit="request"
            onPage={(page) => open({ ...view, page })}
          />
        </>
      )}
    </>
  );
}

export const MyRequestsPage = () => (
  <Page title="My requests">
    <Panel>
      <RequestList mine name="" onClear={() => undefined} />
    </Panel>
  </Page>
);

export function AllRequestsPage() {
  const [address, setAddress] = useSearchParams();
  const [name, setName] = useState('');
  const [searches, setSearches] = useState(0);
  const search = (text: string) => {
    setName(text);
    setAddress(writeView({ ...readView(address), page: 1 }));
  };
  const clear = () => {
    setName('');
    // A new search box, so its text goes too.
    setSearches(searches + 1);
  };
  return (
    <Page title="All requests">
      <Panel>
        <NameSearch key={searches} onSearch={search} />
        <RequestList mine={false} name={name} onClear={clear} />
      </Panel>
    </Page>
  );
}
