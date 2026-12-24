import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useDeal, useHistory, useLoseDeal, useMakeQuotation } from '../api/queries.js';
import type { Deal, Quotation } from '../api/types.js';
import { PencilIcon, PlusIcon } from '../components/icons.js';
import {
  BackLink,
  LoadProblem,
  Loading,
  Mark,
  PageHeading,
  Pagination,
  PhoneLink,
  Refused,
} from '../components/parts.js';
import { ReasonDialog } from '../components/reason-dialog.js';
import { VersionCard } from '../components/version-card.js';
import { useIsDirector } from '../lib/use-user.js';
import { historyDetails, historySentence } from '../words/history-sentence.js';
import { useWords } from '../words/words.js';

const isOpen = ({ stage }: Deal) => stage === 'NEW' || stage === 'QUOTED';
const isUnsent = ({ status }: Quotation) => status === 'DRAFT' || status === 'WAITING';

export function DealPage() {
  const { id = '' } = useParams();
  const deal = useDeal(id);
  const isDirector = useIsDirector();
  if (!deal.data) {
    return deal.error ? <LoadProblem error={deal.error} retry={deal.refetch} /> : <Loading />;
  }
  return (
    <>
      <BackLink to={isDirector ? '/deals' : '/'} text="backToDeals" />
      <Details deal={deal.data} />
      <div className="columns">
        <Quotations deal={deal.data} />
        <History dealId={id} />
      </div>
    </>
  );
}

function Details({ deal }: { deal: Deal }) {
  const { t, money, date } = useWords();
  const maySell = !useIsDirector() && isOpen(deal);
  const [isLosing, setIsLosing] = useState(false);
  return (
    <div className="card">
      <div className="title-row">
        <div className="row-title">
          <PageHeading>{deal.customer}</PageHeading>
          <span data-testid="deal-stage">
            <Mark state={deal.stage} />
          </span>
        </div>
        {maySell && (
          <div className="buttons">
            <Link to={`/deals/${deal.id}/edit`} className="button" data-testid="deal-edit">
              <PencilIcon /> {t('edit')}
            </Link>
            <button type="button" data-testid="deal-lose" onClick={() => setIsLosing(true)}>
              {t('markLost')}
            </button>
          </div>
        )}
      </div>
      <Outcome deal={deal} />
      <p className="typed">{deal.note}</p>
      <dl className="facts">
        <div>
          <dt>{t('phone')}</dt>
          <dd>
            <PhoneLink name={deal.customer} phone={deal.phone} />
          </dd>
        </div>
        <div>
          <dt>{t('expectedAmount')}</dt>
          <dd className="amount" data-testid="deal-expected">
            {money(deal.expectedAmount)}
          </dd>
        </div>
        <div>
          <dt>{t('SALESPERSON')}</dt>
          <dd>{deal.salesperson.name}</dd>
        </div>
      </dl>
      <p className="quiet">{t('since', { date: date(deal.createdAt) })}</p>
      {isLosing && <LoseDialog dealId={deal.id} onClose={() => setIsLosing(false)} />}
    </div>
  );
}

/** How a closed deal ended. */
function Outcome({ deal }: { deal: Deal }) {
  const { t, money, day } = useWords();
  const { stage, closedAt, wonAmount, lostReason } = deal;
  if (!closedAt) return null;
  return (
    <div className="message outcome" data-state={stage} data-testid="deal-outcome">
      {stage === 'WON' ? (
        <strong>{t('wonOn', { day: day(closedAt), amount: money(wonAmount ?? 0) })}</strong>
      ) : (
        <>
          <strong>{t('lostOn', { day: day(closedAt) })}</strong>
          <p className="typed">{lostReason}</p>
        </>
      )}
    </div>
  );
}

function LoseDialog({ dealId, onClose }: { dealId: string; onClose: () => void }) {
  return (
    <ReasonDialog
      id="lose"
      title="markLost"
      hint="lostHint"
      question="whyLost"
      done="dealLost"
      field="reason"
      change={useLoseDeal(dealId)}
      onClose={onClose}
    />
  );
}

function Quotations({ deal }: { deal: Deal }) {
  const { t } = useWords();
  const { quotations } = deal;
  const maySell = !useIsDirector() && isOpen(deal);
  const latest = quotations[0];
  return (
    <section aria-labelledby="quotations-heading">
      <div className="title-row">
        <h2 id="quotations-heading">{t('quotations')}</h2>
        {maySell && latest && !quotations.some(isUnsent) && (
          <NewVersion dealId={deal.id} latest={latest} />
        )}
      </div>
      {!latest && (
        <div className="card empty">
          <p>{t(maySell ? 'noQuotations' : 'noQuotationsYet')}</p>
          {maySell && (
            <Link
              to={`/deals/${deal.id}/quotation`}
              className="button primary"
              data-testid="deal-make-quotation"
            >
              <PlusIcon /> {t('makeQuotation')}
            </Link>
          )}
        </div>
      )}
      <ul className="versions">
        {quotations.map((quotation) => (
          <VersionCard
            key={quotation.id}
            deal={deal}
            quotation={quotation}
            isLatest={quotation === latest}
          />
        ))}
      </ul>
    </section>
  );
}

/** Makes a Draft from the latest version, and opens its form with what is different. */
function NewVersion({ dealId, latest }: { dealId: string; latest: Quotation }) {
  const { t } = useWords();
  const navigate = useNavigate();
  const make = useMakeQuotation(dealId);
  const address = `/deals/${dealId}/quotation`;
  return (
    <>
      {make.error && (
        <Refused error={make.error}>
          {make.error.code === 'NOTHING_LEFT' && <Link to={address}>{t('makeQuotation')}</Link>}
        </Refused>
      )}
      <button
        type="button"
        className={latest.status === 'SENT' ? undefined : 'primary'}
        data-testid="deal-new-version"
        disabled={make.isPending}
        onClick={() =>
          make.mutate(
            { fromQuotationId: latest.id },
            {
              onSuccess: ({ leftOut, earlierPrices }) =>
                void navigate(address, { state: { leftOut, earlierPrices } }),
            },
          )
        }
      >
        <PlusIcon /> {t('newVersion')}
      </button>
    </>
  );
}

function History({ dealId }: { dealId: string }) {
  const words = useWords();
  const [page, setPage] = useState(1);
  const history = useHistory(dealId, page);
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
              <li key={`${entry.kind}-${entry.quotation?.id}-${entry.happenedAt}`}>
                <p>{historySentence(entry, words)}</p>
                {entry.amount !== null && (
                  <p className="quiet amount">{words.money(entry.amount)}</p>
                )}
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
