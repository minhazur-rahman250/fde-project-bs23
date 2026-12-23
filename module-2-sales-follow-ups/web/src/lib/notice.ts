import type { TextKey } from '../words/en.js';
import { Store } from './store.js';

interface Notice {
  text: TextKey;
  /** The page it is for; it is gone on any other. */
  address: string;
}

/** One short message about something that worked. */
export const notice = new Store<Notice | null>(null);

export const showNotice = (text: TextKey, address = window.location.pathname): void =>
  notice.set({ text, address });
