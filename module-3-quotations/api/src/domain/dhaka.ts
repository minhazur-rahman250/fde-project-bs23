export const DAY = 24 * 60 * 60 * 1000;
/** Bangladesh is 6 hours ahead of UTC all year. */
const OFFSET = 6 * 60 * 60 * 1000;
const MONTH = /^2\d{3}-(0[1-9]|1[0-2])$/;

const inDhaka = (moment: Date): string => new Date(moment.getTime() + OFFSET).toISOString();

/** The first moment of the Dhaka day that holds this moment. */
export const startOfDay = (moment: Date): Date =>
  new Date(Math.floor((moment.getTime() + OFFSET) / DAY) * DAY - OFFSET);

/** Whether the text is a month from the year 2000 on, such as 2026-12. */
export const isMonth = (text: string): boolean => MONTH.test(text);

/** The Dhaka month of a moment, such as 2026-12. */
export const monthOf = (moment: Date): string => inDhaka(moment).slice(0, 7);

/** The first moment of a Dhaka month, and the first moment after it (BR-14). */
export function monthBounds(month: string): { start: Date; next: Date } {
  const [year, number] = month.split('-').map(Number) as [number, number];
  const first = (monthIndex: number) => new Date(Date.UTC(year, monthIndex) - OFFSET);
  return { start: first(number - 1), next: first(number) };
}
