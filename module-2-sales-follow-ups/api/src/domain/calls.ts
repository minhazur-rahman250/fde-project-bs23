import { endOfYearAhead, startOfDay, startOfNextDay } from './dhaka.js';
import type { PlannedList } from './types.js';

const MINUTE = 60 * 1000;

/** The one list a planned call is in (BR-06). */
export function listOf(dueAt: Date, now: Date): PlannedList {
  if (dueAt < startOfDay(now)) return 'OVERDUE';
  return dueAt < startOfNextDay(now) ? 'TODAY' : 'UPCOMING';
}

/** Why a call cannot be planned for this time, or null when it can (BR-02). */
export function checkNewTime(dueAt: Date, now: Date): 'IN_PAST' | 'TOO_FAR' | null {
  const presentMinute = Math.floor(now.getTime() / MINUTE) * MINUTE;
  if (dueAt.getTime() < presentMinute) return 'IN_PAST';
  return dueAt < endOfYearAhead(now) ? null : 'TOO_FAR';
}
