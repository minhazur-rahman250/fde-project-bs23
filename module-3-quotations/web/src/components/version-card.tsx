import { useState } from 'react';
import { Link } from 'react-router';
import { useSendBack, useStep, type Step } from '../api/queries.js';
import type { Deal, Quotation } from '../api/types.js';
import { showNotice } from '../lib/notice.js';
import { useIsDirector } from '../lib/use-user.js';
import { APPROVAL_LIMIT } from '../lib/views.js';
import type { TextKey } from '../words/en.js';
import { useWords, type Words } from '../words/words.js';
import { Dialog } from './dialog.js';
import { Form } from './form.js';
import { PencilIcon } from './icons.js';
import { LeaveButton } from './leave.js';
import { Mark, Refused } from './parts.js';
import { ReasonDialog } from './reason-dialog.js';

const DONE = {
  ask: 'askDone',
  'take-back': 'takeBackDone',
  approve: 'approveDone',
  send: 'sendDone',
  accept: 'acceptDone',
  reject: 'rejectDone',
} as const satisfies Record<Step, TextKey>;

interface Props {
  deal: Deal;
  quotation: Quotation;
  /** The latest version shows its products at once. */
  isLatest: boolean;
}

/** One version of a quotation, with the steps that are possible now. */
export function VersionCard({ deal, quotation, isLatest }: Props) {
  const words = useWords();
  const { t, number, money } = words;
  const { id, status, lines } = quotation;
  return (
    <li className="card version" data-state={status} data-testid="version-card">
      <div className="title-row">
        <h3>
          {t('version', { number: number(quotation.number) })} <Mark state={status} />
        </h3>
        <strong className="amount">{money(quotation.total)}</strong>
      </div>
      {datesOf(quotation, words).map((line) => (
        <p key={line} className="quiet">
          {line}
        </p>
      ))}
      {status === 'SENT' && quotation.validUntil && (
        <p>
          <strong data-testid="version-last-day">
            {t('validUntil', { day: words.day(quotation.validUntil) })}
          </strong>
        </p>
      )}
      {quotation.needsApproval && status === 'DRAFT' && (
        <p className="message">{t('mustApprove', { limit: money(APPROVAL_LIMIT) })}</p>
      )}
      {quotation.directorComment && status === 'DRAFT' && (
        <div className="message warning">
          <strong>{t('sentBackWith')}</strong>
          <p className="typed">{quotation.directorComment}</p>
        </div>
      )}
      <details open={isLatest}>
        <summary>{t('products', { count: number(lines.length) })}</summary>
        <ul className="lines">
          {lines.map(({ productId, name, price, quantity }) => (
            <li key={productId}>
              <span>{name}</span>
              <span className="quiet">
                {t('times', { quantity: number(quantity), price: money(price) })}
              </span>
              <span className="amount">{money(price * quantity)}</span>
            </li>
          ))}
        </ul>
      </details>
      {/* What was refused is about the content it was pressed on, so it goes when that changes. */}
      <Actions key={`${id}-${status}`} deal={deal} quotation={quotation} />
    </li>
  );
}

/** When things happened to a version, and who approved it. */
function datesOf(quotation: Quotation, { t, day, time }: Words): string[] {
  const { status, approvedBy, approvedAt, askedAt, sentAt, closedAt } = quotation;
  const lines: string[] = [];
  if (approvedBy && approvedAt) {
    lines.push(t('approvedBy', { name: approvedBy.name, time: time(approvedAt) }));
  }
  if (status === 'DRAFT') lines.push(t('notSentYet'));
  if (status === 'WAITING' && askedAt) lines.push(t('waitingSince', { time: time(askedAt) }));
  if (sentAt) lines.push(t('sentOn', { day: day(sentAt) }));
  if (closedAt && status in CLOSED) {
    lines.push(t(CLOSED[status as keyof typeof CLOSED], { day: day(closedAt) }));
  }
  return lines;
}
const CLOSED = {
  ACCEPTED: 'acceptedOn',
  REJECTED: 'rejectedOn',
  EXPIRED: 'expiredOn',
  CANCELLED: 'cancelledOn',
} as const;

type Asking = 'accept' | 'reject' | 'send-back';

function Actions({ deal, quotation }: Omit<Props, 'isLatest'>) {
  const { t } = useWords();
  const isDirector = useIsDirector();
  const step = useStep(quotation);
  const [asking, setAsking] = useState<Asking | null>(null);
  const { status, needsApproval } = quotation;
  const take = (which: Step) => step.mutate(which, { onSuccess: () => showNotice(DONE[which]) });
  const button = (which: Step | 'send-back', text: TextKey, isMain = false) => ({
    type: 'button' as const,
    className: isMain ? 'primary' : undefined,
    'data-testid': `version-${which}`,
    disabled: step.isPending,
    children: t(text),
  });
  return (
    <>
      {step.error && !asking && <Refused error={step.error} />}
      <div className="buttons">
        {!isDirector && status === 'DRAFT' && (
          <>
            {needsApproval ? (
              <button {...button('ask', 'ask', true)} onClick={() => take('ask')} />
            ) : (
              <button {...button('send', 'send', true)} onClick={() => take('send')} />
            )}
            <Link
              to={`/deals/${deal.id}/quotation`}
              className="button"
              data-testid="version-change"
            >
              <PencilIcon /> {t('change')}
            </Link>
          </>
        )}
        {!isDirector && status === 'WAITING' && (
          <button {...button('take-back', 'takeBack')} onClick={() => take('take-back')} />
        )}
        {!isDirector && status === 'SENT' && (
          <>
            <button {...button('accept', 'accept', true)} onClick={() => setAsking('accept')} />
            <button {...button('reject', 'reject')} onClick={() => setAsking('reject')} />
          </>
        )}
        {isDirector && status === 'WAITING' && (
          <>
            <button {...button('approve', 'approve', true)} onClick={() => take('approve')} />
            <button {...button('send-back', 'sendBack')} onClick={() => setAsking('send-back')} />
          </>
        )}
      </div>
      {(asking === 'accept' || asking === 'reject') && (
        <AnswerDialog
          deal={deal}
          quotation={quotation}
          answer={asking}
          onClose={() => setAsking(null)}
        />
      )}
      {asking === 'send-back' && (
        <SendBackDialog quotation={quotation} onClose={() => setAsking(null)} />
      )}
    </>
  );
}

function SendBackDialog({ quotation, onClose }: { quotation: Quotation; onClose: () => void }) {
  return (
    <ReasonDialog
      id="send-back"
      title="sendBack"
      question="whatToChange"
      done="sendBackDone"
      field="comment"
      change={useSendBack(quotation)}
      onClose={onClose}
    />
  );
}

const ANSWERS = {
  accept: { title: 'accept', question: 'askAccept', yes: 'yesAccepted' },
  reject: { title: 'reject', question: 'askReject', yes: 'yesRefused' },
} as const;

interface AnswerProps {
  deal: Deal;
  quotation: Quotation;
  answer: keyof typeof ANSWERS;
  onClose: () => void;
}

/** Asks once more, because an answer closes the quotation for good. */
function AnswerDialog({ deal, quotation, answer, onClose }: AnswerProps) {
  const { t, number, money } = useWords();
  const step = useStep(quotation);
  const { title, question, yes } = ANSWERS[answer];
  const onSuccess = () => {
    onClose();
    showNotice(DONE[answer]);
  };
  return (
    <Dialog title={t(title)} onClose={onClose}>
      <Form
        id={answer}
        error={step.error}
        sending={step.isPending}
        submitLabel={t(yes)}
        onSubmit={() => step.mutate(answer, { onSuccess })}
        leave={<LeaveButton onClose={onClose} />}
      >
        <p>
          {t(question, {
            customer: deal.customer,
            number: number(quotation.number),
            amount: money(quotation.total),
          })}
        </p>
      </Form>
    </Dialog>
  );
}
