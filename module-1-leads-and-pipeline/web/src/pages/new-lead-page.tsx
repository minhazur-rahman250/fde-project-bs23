import { useNavigate } from 'react-router';
import { useSalespeople, useSaveLead } from '../api/queries.js';
import { detailsOf, EMPTY_DRAFT, LeadForm } from '../components/lead-form.js';
import { BackLink, PageHeading } from '../components/parts.js';
import { showNotice } from '../lib/notice.js';
import { useDraft } from '../lib/use-draft.js';
import { useUser } from '../lib/use-user.js';

export function NewLeadPage() {
  const user = useUser();
  const isOwner = user.role === 'OWNER';
  const navigate = useNavigate();
  const salespeople = useSalespeople(isOwner);
  const save = useSaveLead();
  const [draft, setDraft] = useDraft(user, '/leads/new', EMPTY_DRAFT);
  const submit = () => {
    const salespersonId = isOwner ? draft.salespersonId : undefined;
    save.mutate(
      { ...detailsOf(draft), salespersonId },
      {
        onSuccess: () => {
          showNotice('Lead saved.', '/');
          void navigate('/');
        },
      },
    );
  };
  return (
    <div className="narrow">
      <BackLink to="/">Back to the leads</BackLink>
      <PageHeading>New lead</PageHeading>
      <LeadForm
        draft={draft}
        onChange={setDraft}
        onSubmit={submit}
        error={save.error}
        sending={save.isPending || save.isSuccess}
        submitLabel="Save lead"
        backTo="/"
        salespeople={isOwner ? (salespeople.data ?? []) : undefined}
      />
    </div>
  );
}
