const BANGLA_ZERO = '০'.charCodeAt(0);
const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');

/** Bangladesh is 6 hours ahead of UTC all year. */
const DHAKA_OFFSET = 6 * 60 * 60 * 1000;

// The browser's own Intl formatters take a fifth of a second to start on a slow phone.

/** Whole taka, such as ৳ 1,40,000. */
export const formatTaka = (amount: number): string =>
  `৳ ${String(amount).replace(/\B(?=(\d\d)*\d{3}$)/g, ',')}`;

/** The number typed in a form, or null when the text is not a whole number. */
export function readAmount(typed: string): number | null {
  const digits = typed
    .replace(/[\s,]/g, '')
    .replace(/[০-৯]/g, (digit) => String(digit.charCodeAt(0) - BANGLA_ZERO));
  return /^\d{1,15}$/.test(digits) ? Number(digits) : null;
}

function inDhaka(time: string | Date) {
  // The moment moved by the offset, so that its UTC parts read as Dhaka's. A wrong time throws.
  const [date, clock] = new Date(new Date(time).getTime() + DHAKA_OFFSET).toISOString().split('T');
  const [year, month, day] = date!.split('-');
  return {
    year,
    day: `${Number(day)} ${MONTHS[Number(month) - 1]}`,
    clock: clock!.slice(0, 5),
  };
}

/** The Dhaka date, such as 2 Dec 2026. */
export function formatDate(time: string): string {
  const { day, year } = inDhaka(time);
  return `${day} ${year}`;
}

/** The Dhaka date and time, such as 3 Dec, 11:20; the year is added only for another year. */
export function formatTime(time: string, now: Date): string {
  const { day, year, clock } = inDhaka(time);
  return year === inDhaka(now).year ? `${day}, ${clock}` : `${day} ${year}, ${clock}`;
}
