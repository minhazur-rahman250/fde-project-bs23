import { useEffect, useEffectEvent, useState } from 'react';
import { TextField } from './fields.js';

const PAUSE_MS = 300;

interface Props {
  id: string;
  label: string;
  q: string;
  onSearch: (q: string) => void;
}

/** Sends what is typed after a short pause, and follows the address when that changes by itself. */
export function SearchBox({ id, label, q, onSearch }: Props) {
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
  return <TextField id={id} label={label} type="search" value={text} onChange={setText} />;
}
