import type { Step } from '../api/types.js';
import { STEP_LABELS } from './labels.js';

/** What the leads page shows; it is kept in the page's address. */
export interface ListView {
  q: string;
  step: Step | null;
  waiting: boolean;
  salespersonId: string | null;
  page: number;
}

export const EVERYTHING: ListView = {
  q: '',
  step: null,
  waiting: false,
  salespersonId: null,
  page: 1,
};

const UUID = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/;
const PAGE = /^[1-9]\d{0,8}$/;

/** Reads an address; a wrong value is ignored. */
export function readView(address: URLSearchParams): ListView {
  const step = address.get('step') ?? '';
  const salespersonId = address.get('salespersonId') ?? '';
  const page = address.get('page') ?? '';
  return {
    q: address.get('q') ?? '',
    step: Object.hasOwn(STEP_LABELS, step) ? (step as Step) : null,
    waiting: address.get('waiting') === 'true',
    salespersonId: UUID.test(salespersonId) ? salespersonId : null,
    page: PAGE.test(page) ? Number(page) : 1,
  };
}

/** The address of a view; usual values are left out. */
export function writeView(view: ListView): URLSearchParams {
  const address = new URLSearchParams();
  if (view.q) address.set('q', view.q);
  if (view.step) address.set('step', view.step);
  if (view.waiting) address.set('waiting', 'true');
  if (view.salespersonId) address.set('salespersonId', view.salespersonId);
  if (view.page > 1) address.set('page', String(view.page));
  return address;
}

export const isFiltered = (view: ListView): boolean =>
  Boolean(view.q.trim() || view.step || view.waiting || view.salespersonId);
