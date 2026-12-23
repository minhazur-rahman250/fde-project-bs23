import { Link, Navigate, useSearchParams } from 'react-router';
import { useCalls, useSalespeople } from '../api/queries.js';
import type { CallList } from '../api/types.js';
import { CallCard } from '../components/call-card.js';
import { PersonField } from '../components/fields.js';
import { PhoneIcon } from '../components/icons.js';
import { LoadProblem, Loading, PageHeading, Pagination } from '../components/parts.js';
import { useIsManager } from '../lib/use-user.js';
import { CALL_LISTS, readCallsView, writeView, type CallsView } from '../lib/views.js';
import { useWords } from '../words/words.js';

type Counts = Record<CallList, number>;
type Change = (change: Partial<CallsView>) => void;

/** The most urgent list that has calls. */
const firstList = (counts: Counts): CallList =>
  (['OVERDUE', 'TODAY', 'UPCOMING'] as const).find((list) => counts[list] > 0) ?? 'TODAY';

const addressOf = (view: CallsView) => ({ search: writeView(view).toString() });

/** The calls in four lists. For a salesperson this is the first page. */
export function CallsPage() {
  const { t } = useWords();
  const isManager = useIsManager();
  const [address, setAddress] = useSearchParams();
  const view = readCallsView(address);
  const change: Change = (part) => setAddress(writeView({ ...view, page: 1, ...part }));
  return (
    <>
      <PageHeading>{t(isManager ? 'allCalls' : 'myCalls')}</PageHeading>
      {isManager && <SalespersonFilter view={view} onChange={change} />}
      <Calls view={view} onChange={change} />
    </>
  );
}

function SalespersonFilter({ view, onChange }: { view: CallsView; onChange: Change }) {
  const { t } = useWords();
  const salespeople = useSalespeople();
  return (
    <div className="filters">
      <PersonField
        id="calls-salesperson"
        label={t('SALESPERSON')}
        empty={t('everyone')}
        people={salespeople.data ?? []}
        value={view.salespersonId ?? ''}
        onChange={(id) => onChange({ salespersonId: id || null })}
      />
    </div>
  );
}

function Calls({ view, onChange }: { view: CallsView; onChange: Change }) {
  const { t } = useWords();
  const calls = useCalls(view);
  if (!calls.data) {
    return calls.error ? <LoadProblem error={calls.error} retry={calls.refetch} /> : <Loading />;
  }
  const { items, counts, total, page, pageSize } = calls.data;
  if (!view.list) {
    return <Navigate to={addressOf({ ...view, list: firstList(counts) })} replace />;
  }
  // The last call of the last page may just have been finished.
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (view.page > pages && !calls.isPlaceholderData) {
    return <Navigate to={addressOf({ ...view, page: pages })} replace />;
  }
  return (
    <>
      <Tabs chosen={view.list} counts={counts} onChange={(list) => onChange({ list })} />
      <section aria-label={t(view.list)} aria-busy={calls.isPlaceholderData}>
        {items.length > 0 ? (
          <ul className="calls">
            {items.map((call) => (
              <CallCard key={call.id} call={call} />
            ))}
          </ul>
        ) : (
          <NoCalls list={view.list} counts={counts} />
        )}
        <Pagination
          page={page}
          total={total}
          pageSize={pageSize}
          onChange={(chosen) => onChange({ page: chosen })}
        />
      </section>
    </>
  );
}

interface TabsProps {
  chosen: CallList;
  counts: Counts;
  onChange: (list: CallList) => void;
}

const Tabs = ({ chosen, counts, onChange }: TabsProps) => {
  const { t, number } = useWords();
  return (
    <div className="tabs" role="group" aria-label={t('callLists')}>
      {CALL_LISTS.map((list) => (
        <button
          key={list}
          type="button"
          data-state={list}
          data-testid={`calls-tab-${list}`}
          aria-pressed={list === chosen}
          onClick={() => onChange(list)}
        >
          <strong>{number(counts[list])}</strong> {t(list)}
        </button>
      ))}
    </div>
  );
};

function NoCalls({ list, counts }: { list: CallList; counts: Counts }) {
  const { t } = useWords();
  const isManager = useIsManager();
  const hasNothing = CALL_LISTS.every((each) => counts[each] === 0);
  return (
    <div className="card empty">
      <PhoneIcon />
      <p>{t(hasNothing && !isManager ? 'noCallsAtAll' : `no${list}`)}</p>
      {hasNothing && !isManager && (
        <Link to="/leads" className="button primary" data-testid="calls-to-leads">
          {t('toLeads')}
        </Link>
      )}
    </div>
  );
}
