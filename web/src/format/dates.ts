const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface DateParts {
  year: number;
  month: number;
  day: number;
}

function partsOf(date: string): DateParts {
  const [year = 0, month = 0, day = 0] = date.split('-').map(Number);
  return { year, month, day };
}

/** Midnight UTC of a calendar date; only its UTC fields may be read. */
function utc({ year, month, day }: DateParts): Date {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return date;
}

export function isDate(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const parts = partsOf(text);
  const date = utc(parts);
  return date.getUTCMonth() === parts.month - 1 && date.getUTCDate() === parts.day;
}

/** While a year is typed, a date field gives years such as 0002; those are not picked yet. */
export const isPicked = (text: string): boolean => isDate(text) && partsOf(text).year >= 1900;

/** "7 Jan 2027". The text is taken apart, never converted between time zones. */
export function formatDate(date: string): string {
  const { year, month, day } = partsOf(date);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

/** "Thu 7 Jan 2027" */
export const formatPicked = (date: string): string =>
  `${WEEKDAYS[utc(partsOf(date)).getUTCDay()]} ${formatDate(date)}`;

/** "7 Jan 2027 to 11 Jan 2027", or one date when both are the same. */
export const formatRange = (start: string, end: string): string =>
  start === end ? formatDate(start) : `${formatDate(start)} to ${formatDate(end)}`;

const dhaka = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Dhaka',
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

/** "22 Dec 2026, 10:00", in Dhaka time wherever the device is. */
export function formatTime(instant: string): string {
  const parts = Object.fromEntries(
    dhaka.formatToParts(new Date(instant)).map(({ type, value }) => [type, value]),
  );
  return `${formatDate(`${parts.year}-${parts.month}-${parts.day}`)}, ${parts.hour}:${parts.minute}`;
}
