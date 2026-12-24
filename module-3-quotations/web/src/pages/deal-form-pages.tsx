import type { ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router';
import type { ApiError } from '../api/client.js';
import { useDeal, useEditDeal, useSaveDeal } from '../api/queries.js';
import type { Deal } from '../api/types.js';
import { TextArea, TextField } from '../components/fields.js';
import { Form } from '../components/form.js';
import { LeaveLink } from '../components/leave.js';
import { BackLink, LoadProblem, Loading, PageHeading } from '../components/parts.js';
import { showNotice } from '../lib/notice.js';
import { useDraft } from '../lib/use-draft.js';
import { useUser } from '../lib/use-user.js';
import { readNumber } from '../words/amounts.js';
import { useWords } from '../words/words.js';

interface Draft {
  customer: string;
  phone: string;
  note: string;
  /** As it was typed. */
  expectedAmount: string;
}
const EMPTY: Draft = { customer: '', phone: '', note: '', expectedAmount: '' };

const bodyOf = <T extends Draft>(draft: T) => ({
  ...draft,
  expectedAmount: readNumber(draft.expectedAmount),
});

interface FieldsProps {
  draft: Draft;
  onChange: (change: Partial<Draft>) => void;
  error: ApiError | null;
}

function DealFields({ draft, onChange, error }: FieldsProps) {
  const { t } = useWords();
  const field = (name: keyof Draft) => ({
    id: `deal-form-${name}`,
    value: draft[name],
    onChange: (value: string) => onChange({ [name]: value }),
    error: error?.fields[name],
  });
  return (
    <>
      <TextField label={t('customer')} {...field('customer')} />
      <TextField label={t('phone')} type="tel" hint={t('phoneHint')} {...field('phone')} />
      <TextArea label={t('noteOfDeal')} {...field('note')} />
      <TextField
        label={t('expectedAmount')}
        inputMode="numeric"
        hint={t('amountHint')}
        {...field('expectedAmount')}
      />
    </>
  );
}

/** Opens a deal that has just been saved, and says so there. */
function useOpenSaved() {
  const navigate = useNavigate();
  return {
    onSuccess: ({ id }: Deal) => {
      showNotice('dealSaved', `/deals/${id}`);
      void navigate(`/deals/${id}`);
    },
  };
}

export function NewDealPage() {
  const { t } = useWords();
  const save = useSaveDeal();
  const openSaved = useOpenSaved();
  const [draft, setDraft] = useDraft(useUser(), '/deals/new', EMPTY);
  return (
    <div className="narrow">
      <BackLink to="/" text="backToDeals" />
      <PageHeading>{t('newDeal')}</PageHeading>
      <div className="card">
        <Form
          id="deal-form"
          error={save.error}
          sending={save.isPending || save.isSuccess}
          submitLabel={t('save')}
          onSubmit={() => save.mutate(bodyOf(draft), openSaved)}
          leave={<LeaveLink to="/" />}
        >
          <DealFields
            draft={draft}
            onChange={(change) => setDraft({ ...draft, ...change })}
            error={save.error}
          />
        </Form>
      </div>
    </div>
  );
}

export function EditDealPage() {
  const { t } = useWords();
  const { id = '' } = useParams();
  const deal = useDeal(id);
  let content: ReactNode;
  if (deal.error && !deal.data) content = <LoadProblem error={deal.error} retry={deal.refetch} />;
  // A copy from an earlier page may be old, and its version would be refused.
  else if (!deal.data || !deal.isFetchedAfterMount) content = <Loading />;
  else {
    const loadLatest = async () => (await deal.refetch({ throwOnError: true })).data!;
    content = <EditForm deal={deal.data} loadLatest={loadLatest} />;
  }
  return (
    <div className="narrow">
      <BackLink to={`/deals/${id}`} text="backToDeal" />
      <PageHeading>{t('editDeal')}</PageHeading>
      {content}
    </div>
  );
}

const editOf = ({ customer, phone, note, expectedAmount, version }: Deal) => ({
  customer,
  phone,
  note,
  expectedAmount: String(expectedAmount),
  version,
});

function EditForm({ deal, loadLatest }: { deal: Deal; loadLatest: () => Promise<Deal> }) {
  const { t } = useWords();
  const page = `/deals/${deal.id}`;
  const edit = useEditDeal(deal.id);
  const openSaved = useOpenSaved();
  const [draft, setDraft] = useDraft(useUser(), `${page}/edit`, editOf(deal));
  const replaceWithLatest = async () => {
    const latest = await loadLatest().catch(() => null);
    if (!latest) return;
    setDraft(editOf(latest));
    edit.reset();
  };
  return (
    <div className="card">
      <Form
        id="deal-form"
        error={edit.error}
        sending={edit.isPending || edit.isSuccess}
        submitLabel={t('saveChanges')}
        onSubmit={() => edit.mutate(bodyOf(draft), openSaved)}
        leave={<LeaveLink to={page} />}
        help={
          edit.error?.code === 'DEAL_CHANGED' && (
            <button
              type="button"
              data-testid="deal-form-load-latest"
              onClick={() => void replaceWithLatest()}
            >
              {t('loadLatest')}
            </button>
          )
        }
      >
        <DealFields
          draft={draft}
          onChange={(change) => setDraft({ ...draft, ...change })}
          error={edit.error}
        />
      </Form>
    </div>
  );
}
