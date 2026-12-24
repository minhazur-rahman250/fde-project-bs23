import { Link } from 'react-router';
import { useWords } from '../words/words.js';

/** The way out of a form on a page of its own. */
export const LeaveLink = ({ to }: { to: string }) => (
  <Link to={to} className="button">
    {useWords().t('cancel')}
  </Link>
);

/** The way out of a form in a dialog. */
export const LeaveButton = ({ onClose }: { onClose: () => void }) => (
  <button type="button" data-testid="dialog-cancel" onClick={onClose}>
    {useWords().t('cancel')}
  </button>
);
