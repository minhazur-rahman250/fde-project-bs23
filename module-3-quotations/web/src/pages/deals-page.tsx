import { Link, Navigate, useSearchParams } from 'react-router';
import { useDeals } from '../api/queries.js';
import type { ListedDeal, Stage } from '../api/types.js';
import { PaperIcon, PlusIcon } from '../components/icons.js';
import {
  LoadProblem,
  Loading,
  Mark,
  PageHeading,
  Pagination,
  PhoneLink,
} from '../components/parts.js';
import { SearchBox } from '../components/search-box.js';
import { useIsDirector } from '../lib/use-user.js';
import { readDealsView, STAGES, writeDealsView, type DealsView } from '../lib/views.js';
import { useWords } from '../words/words.js';

type Change = (change: Partial<DealsView>, typing?: boolean) => void;

/** The first page of a salesperson, and every deal for the director. */
export function DealsPage() {
  const { t, month } = useWords();
  const isDirector = useIsDirector();
  const [address, setAddress] = useSearchParams();
  const view = readDealsView(address);
  // Typing replaces the present entry of the browser's history.
  const change: Change = (part, typing = false) =>
    setAddress(writeDealsView({ ...view, page: 1, ...part }), { replace: typing });
  const title = t(isDirector ? 'deals' : 'myDeals');
  return (
    <>
      <div className="title-row">
        <PageHeading>{title}</PageHeading>
        {!isDirector && (
          <Link to="/deals/new" className="button primary" data-testid="deals-new">
            <PlusIcon /> {t('newDeal')}
          </Link>
        )}
      </div>
      <SearchBox
        id="deals-search"
        label={t('searchDeals')}
        q={view.q}
        onSearch={(q) => change({ q }, true)}
      />
      {view.wonIn && (
        <p className="title-row message" data-testid="deals-month">
          <strong>{t('wonInMonth', { month: month(view.wonIn) })}</strong>
          <button
            type="button"
            data-testid="deals-all-months"
            onClick={() => change({ wonIn: null })}
          >
            {t('allMonths')}
          </button>
        </p>
      )}
      <Results view={view} title={title} onChange={change} />
    </>
  );
}

interface ResultsProps {
  view: DealsView;
  title: string;
  onChange: Change;
}

function Results({ view, title, onChange }: ResultsProps) {
  const { t, number } = useWords();
  const deals = useDeals(view);
  if (!deals.data) {
    return deals.error ? <LoadProblem error={deals.error} retry={deals.refetch} /> : <Loading />;
  }
  const { items, counts, total, page, pageSize } = deals.data;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (view.page > pages && !deals.isPlaceholderData) {
    return (
      <Navigate to={{ search: writeDealsView({ ...view, page: pages }).toString() }} replace />
    );
  }
  return (
    <section aria-label={title} aria-busy={deals.isPlaceholderData}>
      <StageTabs view={view} counts={counts} onChange={onChange} />
      <p className="quiet" role="status">
        {t('dealCount', { count: number(total) })}
      </p>
      {total === 0 ? (
        <NoDeals view={view} onChange={onChange} />
      ) : (
        <ul className="rows card">
          {items.map((deal) => (
            <DealRow key={deal.id} deal={deal} />
          ))}
        </ul>
      )}
      <Pagination
        page={page}
        total={total}
        pageSize={pageSize}
        onChange={(chosen) => onChange({ page: chosen })}
      />
    </section>
  );
}

interface TabsProps {
  view: DealsView;
  counts: Record<Stage, number>;
  onChange: Change;
}

/** How many deals are in each stage; pressing one shows only those. */
function StageTabs({ view, counts, onChange }: TabsProps) {
  const { t, number } = useWords();
  const all = STAGES.reduce((sum, stage) => sum + counts[stage], 0);
  const tabs = [
    { stage: null, text: 'all', count: all },
    ...STAGES.map((stage) => ({ stage, text: stage, count: counts[stage] })),
  ] as const;
  return (
    <div className="tabs" role="group" aria-label={t('stages')}>
      {tabs.map(({ stage, text, count }) => (
        <button
          key={text}
          type="button"
          data-state={stage}
          data-testid={`deals-stage-${text}`}
          aria-pressed={view.stage === stage}
          onClick={() => onChange({ stage })}
        >
          <strong>{number(count)}</strong> <span>{t(text)}</span>
        </button>
      ))}
    </div>
  );
}

function DealRow({ deal }: { deal: ListedDeal }) {
  const { t, number, money } = useWords();
  const isDirector = useIsDirector();
  const { id, customer, phone, note, stage, latest, wonAmount, expectedAmount } = deal;
  const amount = wonAmount ?? latest?.total;
  return (
    <li data-testid="deal-row">
      <div>
        <p className="row-title">
          <Link to={`/deals/${id}`}>{customer}</Link> <Mark state={stage} />
        </p>
        <p className="quiet one-line">{note}</p>
        {isDirector && <p className="quiet">{deal.salesperson.name}</p>}
      </div>
      <PhoneLink name={customer} phone={phone} />
      <div className="row-amount">
        <p>
          {amount === undefined && <small className="quiet">{t('expected')} </small>}
          <strong className="amount">{money(amount ?? expectedAmount)}</strong>
        </p>
        {latest && (
          <p className="quiet">
            {t('version', { number: number(latest.number) })} <Mark state={latest.status} />
          </p>
        )}
      </div>
    </li>
  );
}

function NoDeals({ view, onChange }: { view: DealsView; onChange: Change }) {
  const { t } = useWords();
  const isDirector = useIsDirector();
  const isFiltered = Boolean(view.q.trim() || view.stage || view.wonIn);
  return (
    <div className="card empty">
      <PaperIcon />
      <p>{t(isFiltered ? 'noMatch' : 'noDeals')}</p>
      {isFiltered && (
        <button
          type="button"
          data-testid="deals-clear"
          onClick={() => onChange({ q: '', stage: null, wonIn: null })}
        >
          {t('clearSearch')}
        </button>
      )}
      {!isFiltered && !isDirector && <Link to="/deals/new">{t('addFirstDeal')}</Link>}
    </div>
  );
}
