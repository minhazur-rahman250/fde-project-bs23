import { useSyncExternalStore } from 'react';
import type { Session, User } from '../api/types';

export interface ApplyDraft {
  leave_type_id: string;
  start_date: string;
  end_date: string;
  reason: string;
}

export const EMPTY_DRAFT: ApplyDraft = {
  leave_type_id: '',
  start_date: '',
  end_date: '',
  reason: '',
};

interface State {
  session: Session | null;
  /** How the last session of this page ended, and whose it was. */
  ended: 'expired' | 'signed out' | null;
  lastUserId: number | null;
}

// Session storage ends with the browser tab (functional design Q1 A).
const KEY = 'acme-leave-session';

function stored(): Session | null {
  try {
    const session = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Session | null;
    return session?.token && session.user ? session : null;
  } catch {
    return null;
  }
}

let state: State = { session: stored(), ended: null, lastUserId: null };
// Kept in memory only: a reason is personal (code generation plan D-4).
let draft = EMPTY_DRAFT;
const listeners = new Set<() => void>();

function change(next: State): void {
  state = next;
  if (next.session) sessionStorage.setItem(KEY, JSON.stringify(next.session));
  else sessionStorage.removeItem(KEY);
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const currentSession = () => state;
export const useSessionState = (): State => useSyncExternalStore(subscribe, currentSession);

/** The signed-in person. Only for pages inside the layout, which always have one. */
export function useUser(): User {
  const { session } = useSessionState();
  if (!session) throw new Error('No session');
  return session.user;
}

export function signIn(session: Session): void {
  if (state.lastUserId !== session.user.id) draft = EMPTY_DRAFT;
  change({ session, ended: null, lastUserId: state.lastUserId });
}

export function signOut(): void {
  draft = EMPTY_DRAFT;
  change({ session: null, ended: 'signed out', lastUserId: null });
}

/** The API no longer accepts this token. An answer to an older token changes nothing. */
export function expire(token: string): void {
  if (state.session?.token !== token) return;
  change({ session: null, ended: 'expired', lastUserId: state.session.user.id });
}

export const applyDraft = () => draft;
export const keepDraft = (next: ApplyDraft) => void (draft = next);
