export type Language = 'en' | 'bn';

const MONTHS: Record<Language, string[]> = {
  en: 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '),
  bn: 'জানু ফেব্রু মার্চ এপ্রিল মে জুন জুলাই আগস্ট সেপ্টে অক্টো নভে ডিসে'.split(' '),
};
const DAYS: Record<Language, string[]> = {
  en: 'Sun Mon Tue Wed Thu Fri Sat'.split(' '),
  bn: 'রবি সোম মঙ্গল বুধ বৃহস্পতি শুক্র শনি'.split(' '),
};

/** Bangladesh is 6 hours ahead of UTC all year. */
const DHAKA_OFFSET = 6 * 60 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;

// The browser's own Intl formatters take a fifth of a second to start on a slow phone.

/** Whole numbers and dates in the digits of the language. */
export const inDigits = (text: string | number, language: Language): string =>
  language === 'bn'
    ? String(text).replace(/\d/g, (digit) => '০১২৩৪৫৬৭৮৯'[Number(digit)]!)
    : String(text);

/** The moment moved by the offset, so that its UTC parts read as Dhaka's. */
const inDhaka = (moment: string | Date) => new Date(new Date(moment).getTime() + DHAKA_OFFSET);

/** The Dhaka date, such as 13 Dec 2026. */
export function dateText(moment: string | Date, language: Language): string {
  const dhaka = inDhaka(moment);
  const month = MONTHS[language][dhaka.getUTCMonth()]!;
  return inDigits(`${dhaka.getUTCDate()} ${month} ${dhaka.getUTCFullYear()}`, language);
}

/** The Dhaka date and time, such as 13 Dec, 11:00; the year is added only for another year. */
export function timeText(moment: string, now: Date, language: Language): string {
  const dhaka = inDhaka(moment);
  const isThisYear = dhaka.getUTCFullYear() === inDhaka(now).getUTCFullYear();
  const date = dateText(moment, language);
  const clock = inDigits(dhaka.toISOString().slice(11, 16), language);
  return `${isThisYear ? date.slice(0, -5) : date}, ${clock}`;
}

/** The day of the week in Dhaka, such as Sun. */
export const dayText = (moment: string, language: Language): string =>
  DAYS[language][inDhaka(moment).getUTCDay()]!;

/** Today's Dhaka date and later ones, as a date field takes them. */
export const dhakaDate = (now: Date, daysLater = 0): string =>
  new Date(inDhaka(now).getTime() + daysLater * DAY).toISOString().slice(0, 10);

/** The Dhaka hour and minute, as a time field takes them. */
export const dhakaClock = (moment: string): string => inDhaka(moment).toISOString().slice(11, 16);
