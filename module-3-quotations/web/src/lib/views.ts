import type { Stage } from '../api/types.js';
import { isMonth } from '../words/dates.js';

export const STAGES: Stage[] = ['NEW', 'QUOTED', 'WON', 'LOST'];

/** What the list of deals shows; it is kept in the page's address. */
export interface DealsView {
  q: string;
  stage: Stage | null;
  /** Only deals won in this month. */
  wonIn: string | null;
  page: number;
}

const PAGE = /^[1-9]\d{0,8}$/;

const pageIn = (address: URLSearchParams): number => {
  const page = address.get('page') ?? '';
  return PAGE.test(page) ? Number(page) : 1;
};

/** The month in an address, or null when there is none. */
export function monthIn(address: URLSearchParams, name: 'month' | 'wonIn'): string | null {
  const month = address.get(name) ?? '';
  return isMonth(month) ? month : null;
}

/** Reads an address; a wrong value is ignored. */
export const readDealsView = (address: URLSearchParams): DealsView => ({
  q: address.get('q') ?? '',
  stage: STAGES.find((stage) => stage === address.get('stage')) ?? null,
  wonIn: monthIn(address, 'wonIn'),
  page: pageIn(address),
});

/** The address of a view; usual values are left out. */
export function writeDealsView({ q, stage, wonIn, page }: Partial<DealsView>): URLSearchParams {
  const address = new URLSearchParams();
  if (q) address.set('q', q);
  if (stage) address.set('stage', stage);
  if (wonIn) address.set('wonIn', wonIn);
  if (page && page > 1) address.set('page', String(page));
  return address;
}

/** Above this total the screen says early that the director must approve. The API decides. */
export const APPROVAL_LIMIT = 1_00_000;
