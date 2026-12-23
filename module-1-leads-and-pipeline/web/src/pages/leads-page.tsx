import { Link, Navigate, useSearchParams } from 'react-router';
import { useLeads, useSalespeople, useStepTotals } from '../api/queries.js';
import { LeadFilters, StepTotals } from '../components/lead-filters.js';
import { FlowerIcon, PlusIcon } from '../components/icons.js';
import { LeadList, Pagination } from '../components/lead-list.js';
import { LoadProblem, Loading, PageHeading } from '../components/parts.js';
import { EVERYTHING, isFiltered, readView, writeView, type ListView } from '../lib/list-view.js';
import { useUser } from '../lib/use-user.js';

const addressOf = (view: ListView): string => `/?${writeView(view).toString()}`;

export function LeadsPage() {
  const isOwner = useUser().role === 'OWNER';
  const [address, setAddress] = useSearchParams();
  const view = readView(address);
  const totals = useStepTotals();
  const salespeople = useSalespeople(isOwner);
  const change = (part: Partial<ListView>, typing = false) =>
    setAddress(writeView({ ...view, page: 1, ...part }), { replace: typing });
  return (
    <>
      <div className="title-row">
        <div>
          <PageHeading>Leads</PageHeading>
          <p className="quiet">
            {isOwner ? 'Every enquiry, and what it may bring in' : 'Your enquiries'}
          </p>
        </div>
        <Link to="/leads/new" className="button primary" data-testid="leads-add">
          <PlusIcon /> Add enquiry
        </Link>
      </div>
      {totals.data && <StepTotals totals={totals.data} view={view} onChange={change} />}
      <LeadFilters
        view={view}
        onChange={change}
        salespeople={isOwner ? (salespeople.data ?? []) : undefined}
      />
      <Results view={view} onChange={change} />
    </>
  );
}

interface ResultsProps {
  view: ListView;
  onChange: (change: Partial<ListView>) => void;
}

function Results({ view, onChange }: ResultsProps) {
  const leads = useLeads(view);
  if (!leads.data) {
    return leads.error ? <LoadProblem error={leads.error} retry={leads.refetch} /> : <Loading />;
  }
  const { items, total, pageSize } = leads.data;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (view.page > pages && !leads.isPlaceholderData) {
    return <Navigate to={addressOf({ ...view, page: pages })} replace />;
  }
  if (total === 0) return <NoLeads view={view} onChange={onChange} />;
  return (
    <section className="card list" aria-label="Results" aria-busy={leads.isPlaceholderData}>
      <p className="result-count">{total === 1 ? '1 result' : `${total} results`}</p>
      <LeadList leads={items} />
      {pages > 1 && (
        <Pagination page={view.page} pages={pages} onChange={(page) => onChange({ page })} />
      )}
    </section>
  );
}

function NoLeads({ view, onChange }: ResultsProps) {
  if (!isFiltered(view)) {
    return (
      <div className="card empty">
        <FlowerIcon />
        <p>
          No leads yet. <Link to="/leads/new">Add your first enquiry.</Link>
        </p>
      </div>
    );
  }
  return (
    <div className="card empty" role="status">
      <p>No leads match.</p>
      <button type="button" data-testid="lead-filters-clear" onClick={() => onChange(EVERYTHING)}>
        Clear search and filters
      </button>
    </div>
  );
}
