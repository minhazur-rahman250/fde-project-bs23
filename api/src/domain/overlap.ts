import { formatDate } from './dates.js';
import type { DateRange } from './types.js';

/** Two ranges overlap when each starts on or before the other ends (OVL-1). */
export const overlaps = (a: DateRange, b: DateRange): boolean =>
  a.start <= b.end && b.start <= a.end;

/** The earliest of the person's live (pending or approved) requests that shares a day. */
export function findOverlap<T extends DateRange>(wanted: DateRange, live: T[]): T | null {
  const found = live.filter((range) => overlaps(wanted, range));
  found.sort((a, b) => a.start.localeCompare(b.start));
  return found[0] ?? null;
}

export const overlapMessage = (range: DateRange): string =>
  `This overlaps your request of ${formatDate(range.start)} to ${formatDate(range.end)}`;
