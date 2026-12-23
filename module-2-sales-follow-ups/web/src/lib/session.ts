import type { SignedIn, User } from '../api/types.js';
import { Store } from './store.js';

const KEY = 'session';

/** Reads the session kept in this tab; anything unreadable counts as signed out. */
function kept(): SignedIn | null {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as SignedIn | null;
  } catch {
    return null;
  }
}

export const session = new Store<SignedIn | null>(kept());

/** What waits, in memory only, for the same person to sign in again. */
let left: { userId: string; address: string } | null = null;
const drafts = new Map<string, unknown>();

function setSession(value: SignedIn | null): void {
  if (value) sessionStorage.setItem(KEY, JSON.stringify(value));
  else sessionStorage.removeItem(KEY);
  session.set(value);
}

/** Starts a session and gives the address to go to. */
export function startSession(signedIn: SignedIn): string {
  const isSamePerson = left?.userId === signedIn.user.id;
  const address = isSamePerson && left ? left.address : '/';
  if (!isSamePerson) drafts.clear();
  left = null;
  setSession(signedIn);
  return address;
}

/** The API no longer accepts the token: keep the page's address and what was typed. */
export function expireSession(address: string): void {
  const current = session.get();
  if (!current) return;
  left = { userId: current.user.id, address };
  setSession(null);
}

/** Forgets the person in this tab; the API ends the session itself. */
export function endSession(): void {
  left = null;
  drafts.clear();
  setSession(null);
}

/** Whether the last session ended by itself. */
export const hasExpired = (): boolean => left !== null;

const draftKey = (user: User, page: string) => `${user.id} ${page}`;

export const keptDraft = <T>(user: User, page: string): T | undefined =>
  drafts.get(draftKey(user, page)) as T | undefined;

export const keepDraft = (user: User, page: string, draft: unknown): void => {
  drafts.set(draftKey(user, page), draft);
};

/** Forgets a draft when its form is saved or left, but not when the session has just ended. */
export const dropDraft = (user: User, page: string): void => {
  if (session.get()) drafts.delete(draftKey(user, page));
};
