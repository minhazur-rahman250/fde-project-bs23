export const DAY = 24 * 60 * 60 * 1000;
/** Bangladesh is 6 hours ahead of UTC all year. */
const OFFSET = 6 * 60 * 60 * 1000;
/** 1 January 1970 was a Thursday, so the first Sunday was day 3. */
const FIRST_SUNDAY = 3;

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Whether the text is a date that exists, such as 2026-12-13. */
export function isDate(text: string): boolean {
  if (!DATE.test(text)) return false;
  const moment = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(moment.getTime()) && moment.toISOString().startsWith(text);
}

export const isTime = (text: string): boolean => TIME.test(text);

/** The moment of a Dhaka date and time, or null when it does not exist. */
export const fromDhaka = (date: string, time: string): Date | null =>
  isDate(date) && isTime(time) ? new Date(Date.parse(`${date}T${time}:00Z`) - OFFSET) : null;

/** The Dhaka date and time of a moment. */
export function toDhaka(moment: Date): { date: string; time: string } {
  const text = new Date(moment.getTime() + OFFSET).toISOString();
  return { date: text.slice(0, 10), time: text.slice(11, 16) };
}

const dayOf = (moment: Date): number => Math.floor((moment.getTime() + OFFSET) / DAY);
const dayStart = (day: number): Date => new Date(day * DAY - OFFSET);

export const startOfDay = (moment: Date): Date => dayStart(dayOf(moment));
export const startOfNextDay = (moment: Date): Date => dayStart(dayOf(moment) + 1);

/** The week starts on Sunday (BR-08). */
export function startOfWeek(moment: Date): Date {
  const day = dayOf(moment);
  return dayStart(day - ((day - FIRST_SUNDAY) % 7));
}

/** The end of the same date next year; 29 February counts as 1 March. */
export function endOfYearAhead(moment: Date): Date {
  const dhaka = new Date(moment.getTime() + OFFSET);
  const next = Date.UTC(dhaka.getUTCFullYear() + 1, dhaka.getUTCMonth(), dhaka.getUTCDate() + 1);
  return new Date(next - OFFSET);
}
