import type { FieldError, LocalDate, YearPart } from './types.js';

const DAY_MS = 86_400_000;
const FRIDAY = 5;
const SATURDAY = 6;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const toMs = (date: LocalDate): number => Date.parse(`${date}T00:00:00Z`);
const fromMs = (ms: number): LocalDate => new Date(ms).toISOString().slice(0, 10);

export const yearOf = (date: LocalDate): number => Number(date.slice(0, 4));

/** True for a YYYY-MM-DD text naming a day that exists (DATE-7). */
export function isLocalDate(value: unknown): value is LocalDate {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const ms = toMs(value);
  return !Number.isNaN(ms) && fromMs(ms) === value;
}

export const addDays = (date: LocalDate, days: number): LocalDate =>
  fromMs(toMs(date) + days * DAY_MS);

/** The weekend is Friday and Saturday (DATE-2). */
export function isWorkingDay(date: LocalDate): boolean {
  const day = new Date(toMs(date)).getUTCDay();
  return day !== FRIDAY && day !== SATURDAY;
}

/** Working days from start to end, both included; 0 when end is before start (DATE-2). */
export function countWorkingDays(start: LocalDate, end: LocalDate): number {
  const calendarDays = Math.round((toMs(end) - toMs(start)) / DAY_MS) + 1;
  if (calendarDays <= 0) return 0;
  const fullWeeks = Math.floor(calendarDays / 7);
  let count = fullWeeks * 5;
  for (let i = fullWeeks * 7; i < calendarDays; i++) {
    if (isWorkingDay(addDays(start, i))) count++;
  }
  return count;
}

/** One part per calendar year that holds at least one working day (BAL-1). */
export function splitByYear(start: LocalDate, end: LocalDate): YearPart[] {
  const parts: YearPart[] = [];
  for (let year = yearOf(start); year <= yearOf(end); year++) {
    const from = year === yearOf(start) ? start : `${year}-01-01`;
    const to = year === yearOf(end) ? end : `${year}-12-31`;
    const workingDays = countWorkingDays(from, to);
    if (workingDays > 0) parts.push({ year, workingDays });
  }
  return parts;
}

/** Checks the dates of a request against today in Dhaka (DATE-3 to DATE-6). */
export function validateDates(start: LocalDate, end: LocalDate, today: LocalDate): FieldError[] {
  const errors: FieldError[] = [];
  const add = (field: string, message: string) => errors.push({ field, message });

  if (start < today) add('start_date', 'The start date cannot be in the past.');
  const lastYear = yearOf(today) + 1;
  if (end < start) {
    add('end_date', 'The end date must be on or after the start date.');
  } else if (end > `${lastYear}-12-31`) {
    add('end_date', `The end date must be on or before 31 Dec ${lastYear}.`);
  } else if (countWorkingDays(start, end) === 0) {
    if (errors.length === 0) add('start_date', 'These dates contain no working day.');
    add('end_date', 'These dates contain no working day.');
  }
  return errors;
}

/** "2027-01-07" becomes "7 Jan 2027", as messages and letters write dates. */
export function formatDate(date: LocalDate): string {
  return `${Number(date.slice(8, 10))} ${MONTHS[Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}`;
}
