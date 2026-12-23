import { Link, Navigate, useSearchParams } from 'react-router';
import { useLeads, useSalespeople } from '../api/queries.js';
import type { Lead } from '../api/types.js';
import { PersonField } from '../components/fields.js';
import { BookIcon, ClockIcon, PlusIcon } from '../components/icons.js';
import { LoadProblem, Loading, PageHeading, Pagination, PhoneLink } from '../components/parts.js';
import { SearchBox } from '../components/search-box.js';
import { useIsManager } from '../lib/use-user.js';
import { readLeadsView, writeView, type LeadsView } from '../lib/views.js';
import { useWords } from '../words/words.js';

type Change = (change: Partial<LeadsView>, typing?: boolean) => void;

export function LeadsPage() {
  const { t } = useWords();
  const isManager = useIsManager();
  const [address, setAddress] = useSearchParams();
  const view = readLeadsView(address);
  const salespeople = useSalespeople(isManager);
  // Typing replaces the present entry of the browser's history.
  const change: Change = (part, typing = false) =>
    setAddress(writeView({ ...view, page: 1, ...part }), { replace: typing });
  return (
    <>
      <div className="title-row">
        <PageHeading>{t('leads')}</PageHeading>
        <Link to="/leads/new" className="button primary" data-testid="leads-new">
          <PlusIcon /> {t('newLead')}
        </Link>
      </div>
      <div className="filters">
        <SearchBox q={view.q} onSearch={(q) => change({ q }, true)} />
        {isManager && (
          <PersonField
            id="leads-salesperson"
            label={t('SALESPERSON')}
            empty={t('everyone')}
            people={salespeople.data ?? []}
            value={view.salespersonId ?? ''}
            onChange={(id) => change({ salespersonId: id || null })}
          />
        )}
      </div>
      <Results view={view} onChange={change} />
    </>
  );
}

function Results({ view, onChange }: { view: LeadsView; onChange: Change }) {
  const { t, number } = useWords();
  const leads = useLeads(view);
  if (!leads.data) {
    return leads.error ? <LoadProblem error={leads.error} retry={leads.refetch} /> : <Loading />;
  }
  const { items, total, page, pageSize } = leads.data;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (view.page > pages && !leads.isPlaceholderData) {
    return <Navigate to={{ search: writeView({ ...view, page: pages }).toString() }} replace />;
  }
  if (total === 0) return <NoLeads view={view} onChange={onChange} />;
  return (
    <section aria-label={t('leads')} aria-busy={leads.isPlaceholderData}>
      <p className="quiet" role="status">
        {t('leadCount', { count: number(total) })}
      </p>
      <ul className="leads card">
        {items.map((lead) => (
          <LeadRow key={lead.id} lead={lead} />
        ))}
      </ul>
      <Pagination
        page={page}
        total={total}
        pageSize={pageSize}
        onChange={(chosen) => onChange({ page: chosen })}
      />
    </section>
  );
}

function LeadRow({ lead }: { lead: Lead }) {
  const { t, dayAndTime } = useWords();
  const isManager = useIsManager();
  return (
    <li data-testid="lead-row">
      <div>
        <Link to={`/leads/${lead.id}`} className="lead-name">
          {lead.name}
        </Link>
        <p className="quiet lead-note">{lead.note}</p>
      </div>
      <PhoneLink name={lead.name} phone={lead.phone} />
      <p className={lead.nextCallAt ? 'next-call' : 'next-call missing'}>
        <ClockIcon />{' '}
        {lead.nextCallAt ? t('nextCall', { time: dayAndTime(lead.nextCallAt) }) : t('noNextCall')}
      </p>
      {isManager && <p className="quiet">{lead.salesperson.name}</p>}
    </li>
  );
}

function NoLeads({ view, onChange }: { view: LeadsView; onChange: Change }) {
  const { t } = useWords();
  if (view.q.trim() || view.salespersonId) {
    return (
      <div className="card empty" role="status">
        <p>{t('noMatch')}</p>
        <button
          type="button"
          data-testid="leads-clear"
          onClick={() => onChange({ q: '', salespersonId: null })}
        >
          {t('clearSearch')}
        </button>
      </div>
    );
  }
  return (
    <div className="card empty">
      <BookIcon />
      <p>{t('noLeads')}</p>
      <Link to="/leads/new">{t('addFirstLead')}</Link>
    </div>
  );
}
