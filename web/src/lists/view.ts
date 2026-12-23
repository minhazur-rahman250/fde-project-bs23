import type { RequestSort, RequestStatus } from '../api/types';
import { isDate } from '../format/dates';
import { STATUS_WORDS } from '../format/words';

export const PAGE_SIZE = 20;

export const SORT_WORDS: Record<RequestSort, string> = {
  '-created_at': 'Newest sent',
  created_at: 'Oldest sent',
  start_date: 'Earliest start',
  '-start_date': 'Latest start',
};

/** What a list shows. It lives in the page address, so Back and reload keep it. */
export interface ListView {
  page: number;
  status: RequestStatus | '';
  leaveType: number | null;
  from: string;
  to: string;
  sort: RequestSort;
}

export const DEFAULT_VIEW: ListView = {
  page: 1,
  status: '',
  leaveType: null,
  from: '',
  to: '',
  sort: '-created_at',
};

const wholeNumber = (text: string | null): number | null =>
  text !== null && /^[1-9]\d{0,5}$/.test(text) ? Number(text) : null;

const keyOf = <K extends string>(words: Record<K, string>, text: string | null): K | null =>
  text !== null && Object.hasOwn(words, text) ? (text as K) : null;

const dateOf = (text: string | null) => (text !== null && isDate(text) ? text : '');

/** Reads a view from a page address; an unknown or wrong value becomes the default. */
export function readView(address: URLSearchParams): ListView {
  return {
    page: wholeNumber(address.get('page')) ?? 1,
    status: keyOf(STATUS_WORDS, address.get('status')) ?? '',
    leaveType: wholeNumber(address.get('type')),
    from: dateOf(address.get('from')),
    to: dateOf(address.get('to')),
    sort: keyOf(SORT_WORDS, address.get('sort')) ?? DEFAULT_VIEW.sort,
  };
}

/** Writes only what differs from the default. */
export function writeView(view: ListView): URLSearchParams {
  const address = new URLSearchParams();
  if (view.page !== 1) address.set('page', String(view.page));
  if (view.status) address.set('status', view.status);
  if (view.leaveType) address.set('type', String(view.leaveType));
  if (view.from) address.set('from', view.from);
  if (view.to) address.set('to', view.to);
  if (view.sort !== DEFAULT_VIEW.sort) address.set('sort', view.sort);
  return address;
}

export const isFiltered = ({ status, leaveType, from, to }: ListView): boolean =>
  Boolean(status || leaveType || from || to);

export const pageCount = (total: number, size = PAGE_SIZE): number =>
  Math.max(1, Math.ceil(total / size));
