import type { CallList } from '../api/types.js';

export const CALL_LISTS: CallList[] = ['OVERDUE', 'TODAY', 'UPCOMING', 'DONE_THIS_WEEK'];

/** What the calls page shows; it is kept in the page's address. */
export interface CallsView {
  /** Null until the first list with calls is known. */
  list: CallList | null;
  salespersonId: string | null;
  page: number;
}

/** What the leads page shows. */
export interface LeadsView {
  q: string;
  salespersonId: string | null;
  page: number;
}

const UUID = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/;
const PAGE = /^[1-9]\d{0,8}$/;

const idIn = (address: URLSearchParams): string | null => {
  const id = address.get('salespersonId') ?? '';
  return UUID.test(id) ? id : null;
};
const pageIn = (address: URLSearchParams): number => {
  const page = address.get('page') ?? '';
  return PAGE.test(page) ? Number(page) : 1;
};

/** Reads an address; a wrong value is ignored. */
export const readCallsView = (address: URLSearchParams): CallsView => ({
  list: CALL_LISTS.find((list) => list === address.get('list')) ?? null,
  salespersonId: idIn(address),
  page: pageIn(address),
});

export const readLeadsView = (address: URLSearchParams): LeadsView => ({
  q: address.get('q') ?? '',
  salespersonId: idIn(address),
  page: pageIn(address),
});

/** The address of a view; usual values are left out. */
export function writeView(view: Partial<CallsView & LeadsView>): URLSearchParams {
  const address = new URLSearchParams();
  if (view.q) address.set('q', view.q);
  if (view.list) address.set('list', view.list);
  if (view.salespersonId) address.set('salespersonId', view.salespersonId);
  if (view.page && view.page > 1) address.set('page', String(view.page));
  return address;
}
