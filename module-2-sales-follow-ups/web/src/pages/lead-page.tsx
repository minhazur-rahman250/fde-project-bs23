import { useState } from 'react';
import { Link, useParams } from 'react-router';
import {
  useCallsOfLead,
  useHandOver,
  useHistory,
  useLead,
  useSalespeople,
} from '../api/queries.js';
import type { Lead } from '../api/types.js';
import { CallCard } from '../components/call-card.js';
import { PlanDialog } from '../components/call-dialogs.js';
import { Dialog } from '../components/dialog.js';
import { PersonField } from '../components/fields.js';
import { Form } from '../components/form.js';
import { PencilIcon, PlusIcon, SwapIcon } from '../components/icons.js';
import {
  BackLink,
  LoadProblem,
  Loading,
  PageHeading,
  Pagination,
  PhoneLink,
} from '../components/parts.js';
import { showNotice } from '../lib/notice.js';
import { useIsManager } from '../lib/use-user.js';
import { historyDetails, historySentence } from '../words/history-sentence.js';
import { useWords } from '../words/words.js';
import { activeOf } from './lead-form-pages.js';

export function LeadPage() {
  const { id = '' } = useParams();
  const lead = useLead(id);
  if (!lead.data) {
    return lead.error ? <LoadProblem error={lead.error} retry={lead.refetch} /> : <Loading />;
  }
  return (
    <>
      <BackLink to="/leads" text="backToLeads" />
      <Details lead={lead.data} />
      <div className="columns">
        <Calls lead={lead.data} />
        <History lead={lead.data} />
      </div>
    </>
  );
}

function Details({ lead }: { lead: Lead }) {
  const { t, date } = useWords();
  const isManager = useIsManager();
  const [isGiving, setIsGiving] = useState(false);
  return (
    <div className="card">
      <div className="title-row">
        <PageHeading>{lead.name}</PageHeading>
        {isManager ? (
          <button type="button" data-testid="lead-hand-over" onClick={() => setIsGiving(true)}>
            <SwapIcon /> {t('handOver')}
          </button>
        ) : (
          <Link to={`/leads/${lead.id}/edit`} className="button" data-testid="lead-edit">
            <PencilIcon /> {t('edit')}
          </Link>
        )}
      </div>
      <PhoneLink name={lead.name} phone={lead.phone} />
      <p className="typed">{lead.note}</p>
      <p className="quiet">
        {t('SALESPERSON')}: <strong data-testid="lead-salesperson">{lead.salesperson.name}</strong>
        {' · '}
        {t('since', { date: date(lead.createdAt) })}
      </p>
      {isGiving && <HandOverDialog lead={lead} onClose={() => setIsGiving(false)} />}
    </div>
  );
}

function HandOverDialog({ lead, onClose }: { lead: Lead; onClose: () => void }) {
  const { t } = useWords();
  const salespeople = useSalespeople();
  const handOver = useHandOver(lead.id);
  const [chosen, setChosen] = useState('');
  const others = activeOf(salespeople.data).filter(({ id }) => id !== lead.salesperson.id);
  const onSuccess = () => {
    onClose();
    showNotice('leadGiven');
  };
  return (
    <Dialog title={t('handOverTitle')} onClose={onClose}>
      <p className="quiet">{t('handOverHint')}</p>
      <Form
        id="hand-over"
        error={handOver.error}
        sending={handOver.isPending}
        submitLabel={t('give')}
        onSubmit={() => handOver.mutate(chosen, { onSuccess })}
        leave={
          <button type="button" data-testid="dialog-cancel" onClick={onClose}>
            {t('cancel')}
          </button>
        }
      >
        <PersonField
          id="hand-over-salesperson"
          label={t('giveTo')}
          empty={t('chooseSalesperson')}
          people={others}
          value={chosen}
          onChange={setChosen}
          error={handOver.error?.fields.salespersonId}
        />
      </Form>
    </Dialog>
  );
}

function Calls({ lead }: { lead: Lead }) {
  const { t } = useWords();
  const isManager = useIsManager();
  const [page, setPage] = useState(1);
  const [isPlanning, setIsPlanning] = useState(false);
  const calls = useCallsOfLead(lead.id, page);
  return (
    <section aria-labelledby="calls-heading">
      <div className="title-row">
        <h2 id="calls-heading">{t('calls')}</h2>
        {!isManager && (
          <button
            type="button"
            className="primary"
            data-testid="lead-plan-call"
            onClick={() => setIsPlanning(true)}
          >
            <PlusIcon /> {t('planCall')}
          </button>
        )}
      </div>
      {calls.error && !calls.data && <LoadProblem error={calls.error} retry={calls.refetch} />}
      {calls.data?.total === 0 && <p className="card quiet">{t('noCallsOfLead')}</p>}
      {calls.data && (
        <>
          <ul className="calls">
            {calls.data.items.map((call) => (
              <CallCard key={call.id} call={call} isOnLead />
            ))}
          </ul>
          <Pagination {...calls.data} onChange={setPage} />
        </>
      )}
      {isPlanning && <PlanDialog leadId={lead.id} onClose={() => setIsPlanning(false)} />}
    </section>
  );
}

function History({ lead }: { lead: Lead }) {
  const words = useWords();
  const [page, setPage] = useState(1);
  const history = useHistory(lead.id, page);
  return (
    <section aria-labelledby="history-heading">
      <h2 id="history-heading">{words.t('history')}</h2>
      {history.error && !history.data && (
        <LoadProblem error={history.error} retry={history.refetch} />
      )}
      {history.data && (
        <div className="card">
          <ol className="history">
            {history.data.items.map((entry) => (
              <li key={entry.id}>
                <p>{historySentence(entry, lead.name, words)}</p>
                {historyDetails(entry, words).map((line) => (
                  <p key={line} className="quiet typed">
                    {line}
                  </p>
                ))}
                {entry.words && <p className="quiet typed">{entry.words}</p>}
              </li>
            ))}
          </ol>
          <Pagination {...history.data} onChange={setPage} />
        </div>
      )}
    </section>
  );
}
