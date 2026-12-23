import type { LostReason, Source, Step } from '../api/types.js';

export const STEP_LABELS: Record<Step, string> = {
  NEW: 'New',
  PROPOSAL_SENT: 'Proposal sent',
  WON: 'Won',
  LOST: 'Lost',
};

export const SOURCE_LABELS: Record<Source, string> = {
  PHONE: 'Phone',
  FACEBOOK: 'Facebook',
  WEBSITE: 'Website',
};

export const REASON_LABELS: Record<LostReason, string> = {
  TOO_EXPENSIVE: 'Too expensive',
  CHOSE_ANOTHER_SHOP: 'Chose another shop',
  EVENT_CANCELLED: 'Event cancelled',
  NO_ANSWER: 'No answer',
  OTHER: 'Other',
};

/** The reason a lead was lost, in words; the reason Other is told by its own text. */
export const reasonText = (reason: LostReason, text: string | null): string =>
  reason === 'OTHER' && text ? text : REASON_LABELS[reason];

/** The entries of a label table as choices, in their written order. */
export const choicesOf = <T extends string>(labels: Record<T, string>) =>
  (Object.entries(labels) as [T, string][]).map(([value, label]) => ({ value, label }));
