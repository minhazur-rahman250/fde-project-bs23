import type { RequestStatus, Role } from '../api/types';

export const STATUS_WORDS: Record<RequestStatus, string> = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
};

export const ROLE_WORDS: Record<Role, string> = {
  employee: 'Employee',
  line_manager: 'Line manager',
  hr_officer: 'HR officer',
};

/** "1 working day", "3 working days" */
export const count = (n: number, one: string): string => `${n} ${one}${n === 1 ? '' : 's'}`;
