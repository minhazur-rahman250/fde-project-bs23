import { DAY, startOfDay } from './dhaka.js';
import type { QuotationStatus, Stage } from './types.js';

/** A total above this many taka needs the director's approval (BR-09). */
export const APPROVAL_LIMIT = 100_000;
/** How many days after the sending day a quotation can still be accepted (BR-10). */
const VALID_DAYS = 15;

export type Step =
  'CHANGE' | 'ASK' | 'TAKE_BACK' | 'APPROVE' | 'SEND_BACK' | 'SEND' | 'ACCEPT' | 'REJECT';

export type StepRefusal =
  | 'NOT_A_DRAFT'
  | 'NOT_WAITING'
  | 'NOT_SENT'
  | 'QUOTATION_EXPIRED'
  | 'APPROVAL_NEEDED'
  | 'APPROVAL_NOT_NEEDED';

interface Dated {
  status: QuotationStatus;
  validUntil: Date | null;
}

interface Priced extends Dated {
  total: number;
  approvedAt: Date | null;
}

export const isClosed = (stage: Stage): boolean => stage === 'WON' || stage === 'LOST';

export const totalOf = (lines: { price: number; quantity: number }[]): number =>
  lines.reduce((sum, { price, quantity }) => sum + price * quantity, 0);

export const needsApproval = (total: number): boolean => total > APPROVAL_LIMIT;

/** The end of the 15th day after the sending day, in Dhaka. */
export const lastMoment = (sentAt: Date): Date =>
  new Date(startOfDay(sentAt).getTime() + (VALID_DAYS + 1) * DAY - 1);

/** The status as it is now: a Sent quotation is Expired by itself after its last moment. */
export const statusNow = ({ status, validUntil }: Dated, now: Date): QuotationStatus =>
  status === 'SENT' && validUntil && now > validUntil ? 'EXPIRED' : status;

function draftRefusal(step: Step, { total, approvedAt }: Priced): StepRefusal | null {
  const lacksApproval = needsApproval(total) && !approvedAt;
  if (step === 'SEND' && lacksApproval) return 'APPROVAL_NEEDED';
  return step === 'ASK' && !lacksApproval ? 'APPROVAL_NOT_NEEDED' : null;
}

/** Why a step is not possible now, or null when it is. */
export function refusal(step: Step, quotation: Priced, now: Date): StepRefusal | null {
  const status = statusNow(quotation, now);
  switch (step) {
    case 'TAKE_BACK':
    case 'APPROVE':
    case 'SEND_BACK':
      return status === 'WAITING' ? null : 'NOT_WAITING';
    case 'ACCEPT':
    case 'REJECT':
      if (status === 'EXPIRED') return 'QUOTATION_EXPIRED';
      return status === 'SENT' ? null : 'NOT_SENT';
    default:
      return status === 'DRAFT' ? draftRefusal(step, quotation) : 'NOT_A_DRAFT';
  }
}

const OPEN: QuotationStatus[] = ['DRAFT', 'WAITING', 'SENT'];

/**
 * What a quotation becomes when a newer one is sent (REJECTED) or its deal closes (CANCELLED), or
 * null when it stays as it is (BR-11, BR-12).
 */
export function closeAs(
  quotation: Dated,
  now: Date,
  as: 'REJECTED' | 'CANCELLED',
): 'REJECTED' | 'CANCELLED' | 'EXPIRED' | null {
  if (!OPEN.includes(quotation.status)) return null;
  return statusNow(quotation, now) === 'EXPIRED' ? 'EXPIRED' : as;
}
