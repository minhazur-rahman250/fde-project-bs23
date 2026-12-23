import { Link } from 'react-router';
import type { Lead } from '../api/types.js';
import { formatDate, formatTaka } from '../lib/format.js';
import { useIsWide } from '../lib/use-is-wide.js';
import { StepMark, WaitingMark } from './parts.js';

const NameLink = ({ lead }: { lead: Lead }) => <Link to={`/leads/${lead.id}`}>{lead.name}</Link>;

const LeadTable = ({ leads }: { leads: Lead[] }) => (
  <table>
    <caption className="unseen">Leads, newest first</caption>
    <thead>
      <tr>
        <th scope="col">Customer</th>
        <th scope="col">Phone</th>
        <th scope="col">Step</th>
        <th scope="col" className="number">
          Amount
        </th>
        <th scope="col">Came in</th>
        <th scope="col">Salesperson</th>
      </tr>
    </thead>
    <tbody>
      {leads.map((lead) => (
        <tr key={lead.id} data-testid="lead-list-item">
          <th scope="row">
            <NameLink lead={lead} />
          </th>
          <td>{lead.phone}</td>
          <td>
            <StepMark step={lead.step} /> {lead.waiting && <WaitingMark />}
          </td>
          <td className="number">{formatTaka(lead.amount)}</td>
          <td>{formatDate(lead.cameInAt)}</td>
          <td>{lead.salesperson.name}</td>
        </tr>
      ))}
    </tbody>
  </table>
);

const LeadCards = ({ leads }: { leads: Lead[] }) => (
  <ul className="cards" aria-label="Leads, newest first">
    {leads.map((lead) => (
      <li key={lead.id} data-testid="lead-list-item">
        <p className="card-top">
          <NameLink lead={lead} />
          <span>
            <StepMark step={lead.step} /> {lead.waiting && <WaitingMark />}
          </span>
        </p>
        <p className="card-line">
          <span>{lead.phone}</span>
          <span>{formatTaka(lead.amount)}</span>
        </p>
        <p className="card-line quiet">
          <span>Came in {formatDate(lead.cameInAt)}</span>
          <span>{lead.salesperson.name}</span>
        </p>
      </li>
    ))}
  </ul>
);

export function LeadList({ leads }: { leads: Lead[] }) {
  const isWide = useIsWide();
  return isWide ? <LeadTable leads={leads} /> : <LeadCards leads={leads} />;
}

interface PaginationProps {
  page: number;
  pages: number;
  onChange: (page: number) => void;
}

export const Pagination = ({ page, pages, onChange }: PaginationProps) => (
  <nav className="pagination" aria-label="Pages">
    <button
      type="button"
      data-testid="pagination-previous"
      disabled={page <= 1}
      onClick={() => onChange(page - 1)}
    >
      Previous
    </button>
    <span>
      Page {page} of {pages}
    </span>
    <button
      type="button"
      data-testid="pagination-next"
      disabled={page >= pages}
      onClick={() => onChange(page + 1)}
    >
      Next
    </button>
  </nav>
);
