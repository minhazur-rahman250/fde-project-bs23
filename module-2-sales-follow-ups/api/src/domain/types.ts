export const ROLES = ['SALESPERSON', 'MANAGER'] as const;
export type Role = (typeof ROLES)[number];

export const CALL_KINDS = ['CALL', 'MEETING'] as const;
export type CallKind = (typeof CALL_KINDS)[number];

export const CALL_STATES = ['PLANNED', 'DONE', 'CANCELLED'] as const;
export type CallState = (typeof CALL_STATES)[number];

export const CALL_LISTS = ['OVERDUE', 'TODAY', 'UPCOMING', 'DONE_THIS_WEEK'] as const;
export type CallList = (typeof CALL_LISTS)[number];
export type PlannedList = Exclude<CallList, 'DONE_THIS_WEEK'>;

export const HISTORY_KINDS = [
  'LEAD_SAVED',
  'LEAD_EDITED',
  'CALL_PLANNED',
  'CALL_MOVED',
  'CALL_DONE',
  'CALL_CANCELLED',
  'HANDED_OVER',
] as const;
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
