import type { Caller, Source } from './types.js';

export interface LeadDetails {
  name: string;
  phone: string;
  source: Source;
  note: string | null;
  amount: number;
}

/** Whether an edit changes anything, and so counts as a touch (BR-06). */
export const hasChanges = (before: LeadDetails, after: LeadDetails): boolean =>
  before.name !== after.name ||
  before.phone !== after.phone ||
  before.source !== after.source ||
  before.note !== after.note ||
  before.amount !== after.amount;

/** The owner sees every lead; a salesperson sees their own (SR-04). */
export const canSee = (caller: Caller, salespersonId: string): boolean =>
  caller.role === 'OWNER' || caller.id === salespersonId;
