import { Store } from './store.js';

/** One short message about something that worked, for the page at one address. */
export const notice = new Store<{ text: string; address: string } | null>(null);

export const showNotice = (text: string, address: string): void => notice.set({ text, address });
