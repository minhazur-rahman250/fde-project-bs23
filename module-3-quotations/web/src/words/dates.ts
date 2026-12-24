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

/** The Dhaka date without its year when that is the present one. */
function shortDate(moment: string, now: Date, language: Language): string {
  const isThisYear = inDhaka(moment).getUTCFullYear() === inDhaka(now).getUTCFullYear();
  const date = dateText(moment, language);
  return isThisYear ? date.slice(0, -5) : date;
}

/** The Dhaka date and time, such as 13 Dec, 11:00. */
export const timeText = (moment: string, now: Date, language: Language): string =>
  `${shortDate(moment, now, language)}, ${inDigits(inDhaka(moment).toISOString().slice(11, 16), language)}`;

/** The Dhaka day, such as Wed 16 Dec. */
export const dayText = (moment: string, now: Date, language: Language): string =>
  `${DAYS[language][inDhaka(moment).getUTCDay()]!} ${shortDate(moment, now, language)}`;

/** The month of a moment in Dhaka, such as 2026-12. */
export const monthOf = (moment: Date): string => inDhaka(moment).toISOString().slice(0, 7);

export const isMonth = (text: string): boolean => /^20\d\d-(0[1-9]|1[0-2])$/.test(text);

/** The month some months later or earlier. */
export function monthAfter(month: string, count: number): string {
  const [year, number] = month.split('-').map(Number) as [number, number];
  return new Date(Date.UTC(year, number - 1 + count, 1)).toISOString().slice(0, 7);
}

/** A month in words, such as Dec 2026. */
export function monthText(month: string, language: Language): string {
  const [year, number] = month.split('-').map(Number) as [number, number];
  return inDigits(`${MONTHS[language][number - 1]!} ${year}`, language);
}
