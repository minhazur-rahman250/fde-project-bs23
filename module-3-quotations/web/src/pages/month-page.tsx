import { Link, useSearchParams } from 'react-router';
import { useState } from 'react';
import { useNumbers, useWaiting } from '../api/queries.js';
import type { Numbers, Waiting } from '../api/types.js';
import { NextIcon, PreviousIcon } from '../components/icons.js';
import { LoadProblem, Loading, PageHeading, Pagination } from '../components/parts.js';
import { monthIn, writeDealsView } from '../lib/views.js';
import { monthAfter, monthOf } from '../words/dates.js';
import { useWords } from '../words/words.js';

/** The director's first page. */
export function MonthPage() {
  const words = useWords();
  const { t } = words;
  const [address, setAddress] = useSearchParams();
  const now = monthOf(new Date());
  const month = monthIn(address, 'month') ?? now;
  const numbers = useNumbers(month);
  const go = (count: number) => setAddress({ month: monthAfter(month, count) });
  return (
    <>
      <div className="title-row">
        <PageHeading>{t('soldIn', { month: words.month(month) })}</PageHeading>
        <div className="buttons">
          <button type="button" data-testid="month-previous" onClick={() => go(-1)}>
            <PreviousIcon /> {t('previousMonth')}
          </button>
          <button
            type="button"
            data-testid="month-next"
            disabled={month >= now}
            onClick={() => go(1)}
          >
            {t('nextMonth')} <NextIcon />
          </button>
        </div>
      </div>
      {numbers.data ? (
        <MonthNumbers numbers={numbers.data} isOld={numbers.isPlaceholderData} />
      ) : numbers.error ? (
        <LoadProblem error={numbers.error} retry={numbers.refetch} />
      ) : (
        <Loading />
      )}
      <WaitingList />
    </>
  );
}

function MonthNumbers({ numbers, isOld }: { numbers: Numbers; isOld: boolean }) {
  const { t, number, money } = useWords();
  const { month, won, total, sent, accepted } = numbers;
  const address = writeDealsView({ stage: 'WON', wonIn: month });
  return (
    <ul className="totals" aria-busy={isOld}>
      <li className="card" data-state="WON" data-testid="month-won">
        <strong>{number(won)}</strong>
        <span>{t('dealsWon')}</span>
        <Link to={`/deals?${address.toString()}`}>{t('seeThem')}</Link>
      </li>
      <li className="card" data-state="WON" data-testid="month-total">
        <strong>{money(total)}</strong>
        <span>{t('soldTotal')}</span>
      </li>
      <li className="card" data-state="SENT" data-testid="month-accepted">
        <strong>{t('outOf', { accepted: number(accepted), sent: number(sent) })}</strong>
        <span>{t('acceptedSoFar')}</span>
      </li>
    </ul>
  );
}

function WaitingList() {
  const { t } = useWords();
  const [page, setPage] = useState(1);
  const waiting = useWaiting(page);
  return (
    <section aria-labelledby="waiting-heading">
      <h2 id="waiting-heading">{t('waitingForYou')}</h2>
      {waiting.error && !waiting.data && (
        <LoadProblem error={waiting.error} retry={waiting.refetch} />
      )}
      {waiting.data?.total === 0 && <p className="card quiet">{t('nothingWaits')}</p>}
      {waiting.data && waiting.data.total > 0 && (
        <>
          <ul className="rows card">
            {waiting.data.items.map((quotation) => (
              <WaitingRow key={quotation.id} quotation={quotation} />
            ))}
          </ul>
          <Pagination {...waiting.data} onChange={setPage} />
        </>
      )}
    </section>
  );
}

function WaitingRow({ quotation }: { quotation: Waiting }) {
  const { t, number, money, time } = useWords();
  const { deal, salesperson, askedAt, total } = quotation;
  return (
    <li data-testid="waiting-row">
      <div>
        <p className="row-title">
          <Link to={`/deals/${deal.id}`}>{deal.customer}</Link>
        </p>
        <p className="quiet">{t('version', { number: number(quotation.number) })}</p>
      </div>
      <p className="quiet">{t('byAt', { name: salesperson.name, time: time(askedAt) })}</p>
      <p className="row-amount">
        <strong className="amount">{money(total)}</strong>
      </p>
    </li>
  );
}
