export const STEPS = ['NEW', 'PROPOSAL_SENT', 'WON', 'LOST'] as const;
export type Step = (typeof STEPS)[number];

export const SOURCES = ['PHONE', 'FACEBOOK', 'WEBSITE'] as const;
export type Source = (typeof SOURCES)[number];

export const LOST_REASONS = [
  'TOO_EXPENSIVE',
  'CHOSE_ANOTHER_SHOP',
  'EVENT_CANCELLED',
  'NO_ANSWER',
  'OTHER',
] as const;
export type LostReason = (typeof LOST_REASONS)[number];

export const ROLES = ['SALESPERSON', 'OWNER'] as const;
export type Role = (typeof ROLES)[number];

/** The signed-in user. */
export interface Caller {
  id: string;
  name: string;
  role: Role;
}

export interface FieldError {
  field: string;
  message: string;
}
