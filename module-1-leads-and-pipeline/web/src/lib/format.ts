const BANGLA_ZERO = '০'.charCodeAt(0);
const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');

const southAsian = new Intl.NumberFormat('en-IN');
const dhaka = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Dhaka',
  hourCycle: 'h23',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

/** Whole taka, such as ৳ 1,40,000. */
export const formatTaka = (amount: number): string => `৳ ${southAsian.format(amount)}`;

/** The number typed in a form, or null when the text is not a whole number. */
export function readAmount(typed: string): number | null {
  const digits = typed
    .replace(/[\s,]/g, '')
    .replace(/[০-৯]/g, (digit) => String(digit.charCodeAt(0) - BANGLA_ZERO));
  return /^\d{1,15}$/.test(digits) ? Number(digits) : null;
}

function inDhaka(time: string | Date) {
  const parts = dhaka.formatToParts(new Date(time));
  const part = (type: string) => parts.find((found) => found.type === type)!.value;
  return {
    year: part('year'),
    day: `${Number(part('day'))} ${MONTHS[Number(part('month')) - 1]}`,
    clock: `${part('hour')}:${part('minute')}`,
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
