import { useState } from 'react';
import { Link } from 'react-router';
import type { Call } from '../api/types.js';
import { useIsManager } from '../lib/use-user.js';
import { useWords } from '../words/words.js';
import { CancelDialog, FinishDialog, MoveDialog } from './call-dialogs.js';
import { CheckIcon, ClockIcon, CrossIcon, PeopleIcon, PhoneIcon } from './icons.js';
import { Mark, PhoneLink } from './parts.js';

const ACTIONS = [
  { name: 'done', text: 'markDone', Icon: CheckIcon, Dialog: FinishDialog },
  { name: 'move', text: 'move', Icon: ClockIcon, Dialog: MoveDialog },
  { name: 'cancel', text: 'cancelCall', Icon: CrossIcon, Dialog: CancelDialog },
] as const;

function CallActions({ call }: { call: Call }) {
  const { t, time } = useWords();
  const [open, setOpen] = useState<(typeof ACTIONS)[number] | null>(null);
  return (
    <div className="buttons">
      {ACTIONS.map((action) => (
        <button
          key={action.name}
          type="button"
          className={action.name === 'done' ? 'primary' : ''}
          data-testid={`call-card-${action.name}`}
          aria-label={t('actionFor', {
            action: t(action.text),
            name: call.lead.name,
            time: time(call.dueAt),
          })}
          onClick={() => setOpen(action)}
        >
          <action.Icon /> {t(action.text)}
        </button>
      ))}
      {open && <open.Dialog call={call} onClose={() => setOpen(null)} />}
    </div>
  );
}

interface Props {
  call: Call;
  /** On the lead's own page its name and phone are already shown. */
  isOnLead?: boolean;
}

export function CallCard({ call, isOnLead = false }: Props) {
  const { t, dayAndTime } = useWords();
  const isManager = useIsManager();
  const { lead, kind, state, list, salesperson, outcome } = call;
  const mark = list ?? (state === 'DONE' ? 'DONE' : 'CANCELLED');
  return (
    <li className="call" data-state={mark} data-testid="call-card">
      <p className="call-top">
        <span className="call-time">{dayAndTime(call.dueAt)}</span>
        <Mark state={mark} />
        <span className="call-kind">
          {kind === 'CALL' ? <PhoneIcon /> : <PeopleIcon />} {t(kind)}
        </span>
      </p>
      {!isOnLead && (
        <p className="call-lead">
          <Link to={`/leads/${lead.id}`}>{lead.name}</Link>
          <PhoneLink name={lead.name} phone={lead.phone} />
        </p>
      )}
      <p className="typed">{call.note}</p>
      {outcome && (
        <p className="outcome">
          <span className="quiet">{t(state === 'DONE' ? 'whatHappened' : 'whyCancelled')}</span>{' '}
          <span className="typed">{outcome}</span>
        </p>
      )}
      {isManager && <p className="quiet">{salesperson.name}</p>}
      {state === 'PLANNED' && !isManager && <CallActions call={call} />}
    </li>
  );
}
