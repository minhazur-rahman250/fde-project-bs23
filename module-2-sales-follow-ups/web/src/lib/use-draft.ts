import { useEffect, useState } from 'react';
import type { User } from '../api/types.js';
import { dropDraft, keepDraft, keptDraft } from './session.js';

/** The values of a form. They outlive a session that ends while the form is open. */
export function useDraft<T>(user: User, page: string, initial: T) {
  const [draft, setDraft] = useState<T>(() => keptDraft<T>(user, page) ?? initial);
  useEffect(() => keepDraft(user, page, draft), [user, page, draft]);
  useEffect(() => () => dropDraft(user, page), [user, page]);
  return [draft, setDraft] as const;
}
