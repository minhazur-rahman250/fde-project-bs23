import { Link, useParams } from 'react-router';
import { ApiError } from '../api/client.js';
import { useHandOver, useHistory, useLead, useMoveLead, useSalespeople } from '../api/queries.js';
import type { Lead } from '../api/types.js';
import { PencilIcon, PhoneIcon } from '../components/icons.js';
import { StepPath } from '../components/step-path.js';
import { HandOverForm } from '../components/hand-over-form.js';
import {
  BackLink,
  ErrorMessage,
  LoadProblem,
  Loading,
  PageHeading,
  StepMark,
  WaitingMark,
} from '../components/parts.js';
import { StepActions } from '../components/step-actions.js';
import { formatDate, formatTaka } from '../lib/format.js';
import { historySentence } from '../lib/history-sentence.js';
import { reasonText, SOURCE_LABELS, STEP_LABELS } from '../lib/labels.js';
import { showNotice } from '../lib/notice.js';
import { useUser } from '../lib/use-user.js';

export function LeadPage() {
  const { id = '' } = useParams();
  const lead = useLead(id);
  // The lead may have been given to someone else while it was open here.
  const isGone = lead.error instanceof ApiError && lead.error.status === 404;
  if (lead.error && (isGone || !lead.data)) {
    return <LoadProblem error={lead.error} retry={lead.refetch} />;
  }
  return lead.data ? <OpenLead key={id} lead={lead.data} /> : <Loading />;
}

function OpenLead({ lead }: { lead: Lead }) {
  const { id, name, salesperson } = lead;
  const page = `/leads/${id}`;
  const isOwner = useUser().role === 'OWNER';
  const isOpen = lead.allowedSteps.length > 0;
  const salespeople = useSalespeople(isOwner);
  const move = useMoveLead(id);
  const handOver = useHandOver(id);

  const problem = move.error ?? handOver.error;
  const isAboutFields = Object.keys(problem?.fields ?? {}).length > 0;
  return (
    <>
      <BackLink to="/">Back to the leads</BackLink>
      <div className="title-row">
        <div className="name-row">
          <PageHeading>{name}</PageHeading>
          <span>
            <StepMark step={lead.step} /> {lead.waiting && <WaitingMark />}
          </span>
        </div>
        {isOpen && (
          <Link to={`${page}/edit`} className="button" data-testid="lead-edit">
            <PencilIcon /> Edit
          </Link>
        )}
      </div>
      {problem && !isAboutFields && <ErrorMessage>{problem.message}</ErrorMessage>}
      <StepPath step={lead.step} />
      <div className="columns">
        <div className="column">
          <Details lead={lead} />
          <History id={id} name={name} />
        </div>
        <div className="column">
          {isOpen ? (
            <StepActions
              lead={lead}
              error={move.error}
              sending={move.isPending}
              onMove={(input) => {
                handOver.reset();
                move.mutate(input, {
                  onSuccess: () => showNotice(`Moved to ${STEP_LABELS[input.step]}.`, page),
                });
              }}
            />
          ) : (
            <p className="card">This lead is closed.</p>
          )}
          {isOpen && isOwner && salespeople.data && (
            <HandOverForm
              key={salesperson.id}
              lead={lead}
              salespeople={salespeople.data}
              error={handOver.error}
              sending={handOver.isPending}
              onHandOver={(salespersonId) => {
                move.reset();
                handOver.mutate(salespersonId, {
                  onSuccess: (saved) =>
                    showNotice(`Lead given to ${saved.salesperson.name}.`, page),
                });
              }}
            />
          )}
        </div>
      </div>
    </>
  );
}

const Details = ({ lead }: { lead: Lead }) => (
  <section className="card" aria-labelledby="details-heading">
    <h2 id="details-heading">Details</h2>
    <dl className="details">
      {lead.lostReason && (
        <>
          <dt>Lost because</dt>
          <dd>{reasonText(lead.lostReason, lead.lostReasonText)}</dd>
        </>
      )}
      <dt>Phone</dt>
      <dd>
        <a href={`tel:${lead.phone}`}>
          <PhoneIcon /> {lead.phone}
        </a>
      </dd>
      <dt>Expected amount</dt>
      <dd>{formatTaka(lead.amount)}</dd>
      <dt>Source</dt>
      <dd>{SOURCE_LABELS[lead.source]}</dd>
      <dt>Came in</dt>
      <dd>{formatDate(lead.cameInAt)}</dd>
      <dt>Salesperson</dt>
      <dd data-testid="lead-salesperson">{lead.salesperson.name}</dd>
      <dt>Note</dt>
      <dd className="note">{lead.note ?? 'None'}</dd>
    </dl>
  </section>
);

function History({ id, name }: { id: string; name: string }) {
  const history = useHistory(id);
  const now = new Date();
  return (
    <section className="card happened" aria-labelledby="history-heading">
      <h2 id="history-heading">History</h2>
      {history.error && !history.data && (
        <LoadProblem error={history.error} retry={history.refetch} />
      )}
      {history.data?.length === 0 && <p>Nothing has happened since the lead came in.</p>}
      <ol className="history">
        {history.data?.map((entry) => (
          <li key={entry.id} data-testid="history-entry">
            {historySentence(entry, name, now)}
          </li>
        ))}
      </ol>
    </section>
  );
}
