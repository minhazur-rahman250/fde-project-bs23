import { useEffect, useEffectEvent, useState } from 'react';
import { useWords } from '../words/words.js';
import { TextField } from './fields.js';

const PAUSE_MS = 300;

/** Sends what is typed after a short pause, and follows the address when that changes by itself. */
export function SearchBox({ q, onSearch }: { q: string; onSearch: (q: string) => void }) {
  const { t } = useWords();
  const [text, setText] = useState(q);
  const [sent, setSent] = useState(q);
  const [seen, setSeen] = useState(q);
  if (q !== seen) {
    setSeen(q);
    if (q !== sent) {
      setText(q);
      setSent(q);
    }
  }
  const send = useEffectEvent(() => {
    setSent(text);
    onSearch(text);
  });
  useEffect(() => {
    if (text === sent) return;
    const timer = setTimeout(send, PAUSE_MS);
    return () => clearTimeout(timer);
  }, [text, sent]);
  return (
    <TextField
      id="leads-search"
      label={t('searchLeads')}
      type="search"
      value={text}
      onChange={setText}
    />
  );
}
