import { useNavigate, useParams } from 'react-router';
import { useEditLead, useLead } from '../api/queries.js';
import type { Lead } from '../api/types.js';
import { detailsOf, draftOf, LeadForm, type LeadDraft } from '../components/lead-form.js';
import { BackLink, ErrorMessage, LoadProblem, Loading, PageHeading } from '../components/parts.js';
import { showNotice } from '../lib/notice.js';
import { useDraft } from '../lib/use-draft.js';
import { useUser } from '../lib/use-user.js';

export function EditLeadPage() {
  const { id = '' } = useParams();
  const lead = useLead(id);
  if (lead.error && !lead.data) return <LoadProblem error={lead.error} retry={lead.refetch} />;
  // A copy from an earlier page may be old, and its version would be refused.
  if (!lead.data || !lead.isFetchedAfterMount) return <Loading />;
  return (
    <div className="narrow">
      <BackLink to={`/leads/${id}`}>Back to the lead</BackLink>
      <PageHeading>Edit lead</PageHeading>
      {lead.data.allowedSteps.length === 0 ? (
        <ErrorMessage>This lead is closed.</ErrorMessage>
      ) : (
        <EditForm
          lead={lead.data}
          loadLatest={async () => (await lead.refetch({ throwOnError: true })).data!}
        />
      )}
    </div>
  );
}

type EditDraft = LeadDraft & { version: number };

const editOf = (lead: Lead): EditDraft => ({ ...draftOf(lead), version: lead.version });

function EditForm({ lead, loadLatest }: { lead: Lead; loadLatest: () => Promise<Lead> }) {
  const page = `/leads/${lead.id}`;
  const navigate = useNavigate();
  const edit = useEditLead(lead.id);
  const [draft, setDraft] = useDraft<EditDraft>(useUser(), `${page}/edit`, editOf(lead));
  const submit = () =>
    edit.mutate(
      { ...detailsOf(draft), version: draft.version },
      {
        onSuccess: () => {
          showNotice('Changes saved.', page);
          void navigate(page);
        },
      },
    );
  const replaceWithLatest = async () => {
    const latest = await loadLatest().catch(() => null);
    if (!latest) return;
    setDraft(editOf(latest));
    edit.reset();
  };
  return (
    <LeadForm
      draft={draft}
      onChange={(changed) => setDraft({ ...changed, version: draft.version })}
      onSubmit={submit}
      error={edit.error}
      sending={edit.isPending || edit.isSuccess}
      submitLabel="Save changes"
      backTo={page}
      help={
        edit.error?.code === 'LEAD_CHANGED' && (
          <button
            type="button"
            data-testid="lead-form-load-latest"
            onClick={() => void replaceWithLatest()}
          >
            Load the latest
          </button>
        )
      }
    />
  );
}
