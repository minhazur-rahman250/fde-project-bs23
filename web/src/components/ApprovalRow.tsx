import { useQueries } from '@tanstack/react-query';
import { useId, useState, type Ref } from 'react';
import { act, type ActionEffects } from '../api/actions';
import { api } from '../api/client';
import { balancesQuery } from '../api/queries';
import type { LeaveRequest } from '../api/types';
import { formatRange } from '../format/dates';
import { count } from '../format/words';
import styles from './ApprovalRow.module.css';
import { BalanceTable } from './BalanceTable';
import { Fact, Facts } from './Facts';
import { LongTextField } from './Field';
import { Button, Failure, Loading, Problem, StatusLabel } from './parts';
import { RequestActions } from './RequestActions';
import { useSending } from './useSending';

/** The requester's balances in every year the request touches (DEC-5). */
function BalancePanel({ request }: { request: LeaveRequest }) {
  const { employee, leave_type, parts } = request;
  const years = useQueries({
    queries: parts.map((part) => balancesQuery(employee.id, part.year)),
  });
  return years.map((year, index) => (
    <div key={parts[index]?.year}>
      {year.isPending && <Loading />}
      {year.isError && <Failure error={year.error} onRetry={() => void year.refetch()} />}
      {year.data && <BalanceTable balances={year.data} firstTypeId={leave_type.id} />}
    </div>
  ));
}

interface DecideProps extends ActionEffects {
  request: LeaveRequest;
  onDecided: (request: LeaveRequest) => void;
}

/** The comment and both buttons: one press decides (DEC-2). */
function Decide({ request, onDecided, ...effects }: DecideProps) {
  const [comment, setComment] = useState('');
  const [pressed, setPressed] = useState<'approve' | 'reject'>();
  const { form, busy, send, clear, errors, message } = useSending(['comment']);
  const { id, employee } = request;
  const what = `${employee.name}, ${formatRange(request.start_date, request.end_date)}`;

  const decide = (action: 'approve' | 'reject') => () => {
    if (!busy) setPressed(action);
    const options = { params: { path: { id } }, body: { comment } };
    void send(
      () =>
        action === 'approve'
          ? act(id, api.POST('/leave-requests/{id}/approve', options), effects)
          : act(id, api.POST('/leave-requests/{id}/reject', options), effects),
      onDecided,
    );
  };
  return (
    <form ref={form} onSubmit={(event) => event.preventDefault()}>
      {request.status === 'pending' && (
        <>
          <LongTextField
            label="Comment"
            name="comment"
            hint="Needed to reject"
            value={comment}
            error={errors.comment}
            onChange={(value) => (setComment(value), clear('comment'))}
          />
          <div className={styles.buttons}>
            <Button
              kind="main"
              busy={busy && pressed === 'approve'}
              aria-label={`Approve ${what}`}
              onClick={decide('approve')}
            >
              Approve
            </Button>
            <Button
              busy={busy && pressed === 'reject'}
              aria-label={`Reject ${what}`}
              onClick={decide('reject')}
            >
              Reject
            </Button>
          </div>
        </>
      )}
      {message && <Problem>{message}</Problem>}
    </form>
  );
}

interface ApprovalRowProps extends DecideProps {
  headingRef: Ref<HTMLHeadingElement>;
}

export function ApprovalRow({ headingRef, ...props }: ApprovalRowProps) {
  const [balanceOpen, setBalanceOpen] = useState(false);
  const panel = useId();
  const { request, onChanged, onGone } = props;
  const { employee, decision, status } = request;
  return (
    <li className={styles.row}>
      <div className={styles.what}>
        <h2 ref={headingRef} tabIndex={-1}>
          {employee.name}
        </h2>
        <Facts>
          <Fact label="Leave type">{request.leave_type.name}</Fact>
          <Fact label="Dates">{formatRange(request.start_date, request.end_date)}</Fact>
          <Fact label="Length">{count(request.working_days, 'working day')}</Fact>
          <Fact label="Reason">{request.reason}</Fact>
          <Fact label="Status">
            <StatusLabel status={status} />
          </Fact>
          {decision?.comment && <Fact label="Comment">{decision.comment}</Fact>}
        </Facts>
        {status === 'pending' && (
          <Button
            aria-expanded={balanceOpen}
            aria-controls={panel}
            aria-label={`${balanceOpen ? 'Hide' : 'Show'} balance, ${employee.name}`}
            onClick={() => setBalanceOpen(!balanceOpen)}
          >
            {balanceOpen ? 'Hide balance' : 'Show balance'}
          </Button>
        )}
      </div>
      <div className={styles.decide}>
        <Decide {...props} />
        <RequestActions request={request} onChanged={onChanged} onGone={onGone} />
      </div>
      <div id={panel} className={styles.balance}>
        {balanceOpen && <BalancePanel request={request} />}
      </div>
    </li>
  );
}
