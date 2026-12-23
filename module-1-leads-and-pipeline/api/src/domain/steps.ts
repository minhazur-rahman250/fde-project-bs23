import type { FieldError, LostReason, Step } from './types.js';

const NEXT_STEPS: Record<Step, readonly Step[]> = {
  NEW: ['PROPOSAL_SENT', 'LOST'],
  PROPOSAL_SENT: ['WON', 'LOST'],
  WON: [],
  LOST: [],
};

const MAX_REASON_TEXT = 200;

/** The steps a lead may move to next (BR-03). */
export const allowedSteps = (from: Step): readonly Step[] => NEXT_STEPS[from];

export const canMove = (from: Step, to: Step): boolean => allowedSteps(from).includes(to);

/** A Won or Lost lead never changes again (BR-04). */
export const isClosed = (step: Step): boolean => allowedSteps(step).length === 0;

/** Whether the Lost reason and its text fit the step the lead moves to. */
export function checkLostReason(to: Step, reason?: LostReason, text?: string): FieldError[] {
  const errors: FieldError[] = [];
  if (to === 'LOST' && !reason) {
    errors.push({ field: 'lostReason', message: 'Choose why the lead was lost.' });
  }
  if (to !== 'LOST' && reason) {
    errors.push({ field: 'lostReason', message: 'A reason is only for a lost lead.' });
  }
  const textError = checkReasonText(to === 'LOST' && reason === 'OTHER', text);
  if (textError) errors.push({ field: 'lostReasonText', message: textError });
  return errors;
}

function checkReasonText(needed: boolean, text = ''): string | null {
  if (!needed) return text ? 'Text is only for the reason Other.' : null;
  if (!text) return 'Say why the lead was lost.';
  return [...text].length > MAX_REASON_TEXT ? 'Use 200 characters or fewer.' : null;
}
