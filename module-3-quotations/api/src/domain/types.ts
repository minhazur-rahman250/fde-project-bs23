export const ROLES = ['SALESPERSON', 'DIRECTOR'] as const;
export type Role = (typeof ROLES)[number];

export const STAGES = ['NEW', 'QUOTED', 'WON', 'LOST'] as const;
export type Stage = (typeof STAGES)[number];

export const QUOTATION_STATUSES = [
  'DRAFT',
  'WAITING',
  'SENT',
  'ACCEPTED',
  'REJECTED',
  'EXPIRED',
  'CANCELLED',
] as const;
export type QuotationStatus = (typeof QUOTATION_STATUSES)[number];

/** What is saved in a history. */
export const SAVED_KINDS = [
  'DEAL_SAVED',
  'DEAL_EDITED',
  'DEAL_WON',
  'DEAL_LOST',
  'QUOTATION_MADE',
  'QUOTATION_CHANGED',
  'APPROVAL_ASKED',
  'TAKEN_BACK',
  'APPROVED',
  'SENT_BACK',
  'SENT',
  'ACCEPTED',
  'REJECTED',
  'REPLACED',
  'CANCELLED',
] as const;
/** Nobody does an expiry, so it is worked out when a history is read. */
export const HISTORY_KINDS = [...SAVED_KINDS, 'EXPIRED'] as const;
export type HistoryKind = (typeof HISTORY_KINDS)[number];

export interface Person {
  id: string;
  name: string;
}

/** The signed-in user. */
export interface Caller extends Person {
  role: Role;
  sessionId: string;
  twoStepOn: boolean;
}

export interface FieldChange {
  field: string;
  from: string;
  to: string;
}
