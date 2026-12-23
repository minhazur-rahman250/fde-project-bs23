import type { ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import type { ApiError } from '../api/client.js';
import { useEditLead, useLead, useSalespeople, useSaveLead } from '../api/queries.js';
import type { Lead, Salesperson } from '../api/types.js';
import { PersonField, TextArea, TextField } from '../components/fields.js';
import { Form } from '../components/form.js';
import { BackLink, LoadProblem, Loading, PageHeading } from '../components/parts.js';
import { showNotice } from '../lib/notice.js';
import { useDraft } from '../lib/use-draft.js';
import { useIsManager, useUser } from '../lib/use-user.js';
import { useWords } from '../words/words.js';

interface Draft {
  name: string;
  phone: string;
  note: string;
}
const EMPTY = { name: '', phone: '', note: '', salespersonId: '' };

interface FieldsProps {
  draft: Draft;
  onChange: (change: Partial<Draft>) => void;
  error: ApiError | null;
}

function LeadFields({ draft, onChange, error }: FieldsProps) {
  const { t } = useWords();
  return (
    <>
      <TextField
        id="lead-form-name"
        label={t('customer')}
        value={draft.name}
        onChange={(name) => onChange({ name })}
        error={error?.fields.name}
      />
      <TextField
        id="lead-form-phone"
        label={t('phone')}
        type="tel"
        hint={t('phoneHint')}
        value={draft.phone}
        onChange={(phone) => onChange({ phone })}
        error={error?.fields.phone}
      />
      <TextArea
        id="lead-form-note"
        label={t('noteOfLead')}
        value={draft.note}
        onChange={(note) => onChange({ note })}
        error={error?.fields.note}
      />
    </>
  );
}

const Leave = ({ to }: { to: string }) => (
  <Link to={to} className="button">
    {useWords().t('cancel')}
  </Link>
);

/** Opens a lead that has just been saved, and says so there. */
function useOpenSaved() {
  const navigate = useNavigate();
  return {
    onSuccess: ({ id }: Lead) => {
      showNotice('leadSaved', `/leads/${id}`);
      void navigate(`/leads/${id}`);
    },
  };
}

export function NewLeadPage() {
  const { t } = useWords();
  const isManager = useIsManager();
  const salespeople = useSalespeople(isManager);
  const save = useSaveLead();
  const openSaved = useOpenSaved();
  const [draft, setDraft] = useDraft(useUser(), '/leads/new', EMPTY);
  const { salespersonId, ...lead } = draft;
  return (
    <div className="narrow">
      <BackLink to="/leads" text="backToLeads" />
      <PageHeading>{t('newLead')}</PageHeading>
      <div className="card">
        <Form
          id="lead-form"
          error={save.error}
          sending={save.isPending || save.isSuccess}
          submitLabel={t('save')}
          onSubmit={() =>
            save.mutate({ ...lead, ...(salespersonId && { salespersonId }) }, openSaved)
          }
          leave={<Leave to="/leads" />}
        >
          <LeadFields
            draft={lead}
            onChange={(change) => setDraft({ ...draft, ...change })}
            error={save.error}
          />
          {isManager && (
            <PersonField
              id="lead-form-salesperson"
              label={t('SALESPERSON')}
              empty={t('chooseSalesperson')}
              people={activeOf(salespeople.data)}
              value={salespersonId}
              onChange={(id) => setDraft({ ...draft, salespersonId: id })}
              error={save.error?.fields.salespersonId}
            />
          )}
        </Form>
      </div>
    </div>
  );
}

export const activeOf = (people: Salesperson[] = []): Salesperson[] =>
  people.filter(({ active }) => active);

export function EditLeadPage() {
  const { t } = useWords();
  const { id = '' } = useParams();
  const lead = useLead(id);
  let content: ReactNode;
  if (lead.error && !lead.data) content = <LoadProblem error={lead.error} retry={lead.refetch} />;
  // A copy from an earlier page may be old, and its version would be refused.
  else if (!lead.data || !lead.isFetchedAfterMount) content = <Loading />;
  else {
    const loadLatest = async () => (await lead.refetch({ throwOnError: true })).data!;
    content = <EditForm lead={lead.data} loadLatest={loadLatest} />;
  }
  return (
    <div className="narrow">
      <BackLink to={`/leads/${id}`} text="backToLead" />
      <PageHeading>{t('editLead')}</PageHeading>
      {content}
    </div>
  );
}

const editOf = ({ name, phone, note, version }: Lead) => ({ name, phone, note, version });

function EditForm({ lead, loadLatest }: { lead: Lead; loadLatest: () => Promise<Lead> }) {
  const { t } = useWords();
  const page = `/leads/${lead.id}`;
  const edit = useEditLead(lead.id);
  const openSaved = useOpenSaved();
  const [draft, setDraft] = useDraft(useUser(), `${page}/edit`, editOf(lead));
  const replaceWithLatest = async () => {
    const latest = await loadLatest().catch(() => null);
    if (!latest) return;
    setDraft(editOf(latest));
    edit.reset();
  };
  return (
    <div className="card">
      <Form
        id="lead-form"
        error={edit.error}
        sending={edit.isPending || edit.isSuccess}
        submitLabel={t('saveChanges')}
        onSubmit={() => edit.mutate(draft, openSaved)}
        leave={<Leave to={page} />}
        help={
          edit.error?.code === 'LEAD_CHANGED' && (
            <button
              type="button"
              data-testid="lead-form-load-latest"
              onClick={() => void replaceWithLatest()}
            >
              {t('loadLatest')}
            </button>
          )
        }
      >
        <LeadFields
          draft={draft}
          onChange={(change) => setDraft({ ...draft, ...change })}
          error={edit.error}
        />
      </Form>
    </div>
  );
}
