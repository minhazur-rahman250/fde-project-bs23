import type { RequestStatus, Role } from './types.js';

export type RequestAction = 'approve' | 'reject' | 'cancel';

const RESULT: Record<RequestAction, RequestStatus> = {
  approve: 'approved',
  reject: 'rejected',
  cancel: 'cancelled',
};

/** The status after an action, or null when it is not allowed: only pending can change (ST-1, ST-2). */
export const nextStatus = (current: RequestStatus, action: RequestAction): RequestStatus | null =>
  current === 'pending' ? RESULT[action] : null;

export interface Decider {
  userId: number;
  role: Role;
  /** The team this line manager leads, if any. */
  ledTeamId: number | null;
}

export interface Requester {
  userId: number;
  role: Role;
  teamId: number | null;
}

/** Who decides this person's requests (ACC-4). */
export function deciderRoleFor(role: Role): Role | null {
  if (role === 'employee') return 'line_manager';
  return role === 'line_manager' ? 'hr_officer' : null;
}

export type DecisionRight = 'allowed' | 'own_request' | 'not_hr_decision' | 'not_found';

/** Whether the caller decides this requester's requests, judged now (ACC-4 to ACC-7). */
export function decisionRight(caller: Decider, requester: Requester): DecisionRight {
  if (caller.userId === requester.userId) return 'own_request';
  const rightRole = deciderRoleFor(requester.role) === caller.role;
  if (caller.role === 'hr_officer') return rightRole ? 'allowed' : 'not_hr_decision';
  const leadsTeam = caller.ledTeamId !== null && caller.ledTeamId === requester.teamId;
  return rightRole && leadsTeam ? 'allowed' : 'not_found';
}
