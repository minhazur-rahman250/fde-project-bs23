import { useState } from 'react';
import type { ApiError } from '../api/client.js';
import { showNotice } from '../lib/notice.js';
import type { TextKey } from '../words/en.js';
import { useWords } from '../words/words.js';
import { Dialog } from './dialog.js';
import { TextArea } from './fields.js';
import { Form } from './form.js';
import { LeaveButton } from './leave.js';

interface Props {
  id: string;
  title: TextKey;
  hint?: TextKey;
  question: TextKey;
  done: TextKey;
  /** The name of the text in the request. */
  field: 'reason' | 'comment';
  change: {
    error: ApiError | null;
    isPending: boolean;
    mutate: (text: string, options: { onSuccess: () => void }) => void;
  };
  onClose: () => void;
}

/** A step that needs a few words. */
export function ReasonDialog(props: Props) {
  const { id, title, hint, question, done, field, change, onClose } = props;
  const { t } = useWords();
  const [text, setText] = useState('');
  const onSuccess = () => {
    onClose();
    showNotice(done);
  };
  return (
    <Dialog title={t(title)} onClose={onClose}>
      {hint && <p className="quiet">{t(hint)}</p>}
      <Form
        id={id}
        error={change.error}
        sending={change.isPending}
        submitLabel={t(title)}
        onSubmit={() => change.mutate(text, { onSuccess })}
        leave={<LeaveButton onClose={onClose} />}
      >
        <TextArea
          id={`${id}-${field}`}
          label={t(question)}
          value={text}
          onChange={setText}
          error={change.error?.fields[field]}
        />
      </Form>
    </Dialog>
  );
}
