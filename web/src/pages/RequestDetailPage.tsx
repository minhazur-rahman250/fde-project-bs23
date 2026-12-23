import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';
import { requestQuery } from '../api/queries';
import type { LeaveRequest, Role } from '../api/types';
import { Fact, Facts } from '../components/Facts';
import { Page, Panel } from '../components/Page';
import { Failure, Loading, StatusLabel } from '../components/parts';
import { RequestActions } from '../components/RequestActions';
import { formatRange, formatTime } from '../format/dates';
import { count } from '../format/words';
import { useUser } from '../session/session';

const BACK: Record<Role, { to: string; label: string }> = {
  employee: { to: '/my-requests', label: 'Back to My requests' },
  line_manager: { to: '/approvals', label: 'Back to Approvals' },
  hr_officer: { to: '/all-requests', label: 'Back to All requests' },
};

function RequestFacts({ request }: { request: LeaveRequest }) {
  const { decision, parts } = request;
  const byYear = parts.map((part) => `${part.working_days} in ${part.year}`).join(', ');
  return (
    <Facts>
      <Fact label="Employee">{request.employee.name}</Fact>
      <Fact label="Leave type">{request.leave_type.name}</Fact>
      <Fact label="Dates">{formatRange(request.start_date, request.end_date)}</Fact>
      <Fact label="Length">
        {count(request.working_days, 'working day')}
        {parts.length > 1 && ` (${byYear})`}
      </Fact>
      <Fact label="Reason">{request.reason}</Fact>
      <Fact label="Status">
        <StatusLabel status={request.status} />
      </Fact>
      <Fact label="Sent">{formatTime(request.created_at)}</Fact>
      {decision && (
        <>
          <Fact label="Decided by">{decision.decider.name}</Fact>
          <Fact label="Decided">{formatTime(decision.decided_at)}</Fact>
          {decision.comment && <Fact label="Comment">{decision.comment}</Fact>}
        </>
      )}
      {request.cancelled_at && <Fact label="Cancelled">{formatTime(request.cancelled_at)}</Fact>}
    </Facts>
  );
}

export function RequestDetailPage() {
  const id = Number(useParams().id);
  const back = BACK[useUser().role];
  const queries = useQueryClient();
  const query = requestQuery(id);
  const { data, error, isPending, refetch } = useQuery(query);
  return (
    <Page title="Leave request">
      {isPending && <Loading />}
      {error && <Failure error={error} onRetry={() => void refetch()} back={back} />}
      {data && !error && (
        <>
          <Panel>
            <RequestFacts request={data} />
            <RequestActions
              request={data}
              onChanged={(request) => queries.setQueryData(query.queryKey, request)}
              onGone={() => void refetch()}
            />
          </Panel>
          <p>
            <Link to={back.to}>{back.label}</Link>
          </p>
        </>
      )}
    </Page>
  );
}
