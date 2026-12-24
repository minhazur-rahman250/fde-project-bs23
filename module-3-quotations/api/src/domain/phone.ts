const MOBILE = /^01[3-9]\d{8}$/;
const LANDLINE = /^0[2-9]\d{7,9}$/;
const PHONE_SEARCH = /^\+?[\d\s()-]*\d[\d\s()-]*$/;
const BANGLA_ZERO = '০'.charCodeAt(0);

const readBanglaDigits = (text: string): string =>
  text.replace(/[০-৯]/g, (digit) => String(digit.charCodeAt(0) - BANGLA_ZERO));

const withoutGaps = (text: string): string => text.replace(/[\s()-]/g, '');

/** One form for every way of typing a phone, or null when it is not a Bangladesh phone. */
export function toStandardPhone(typed: string): string | null {
  const phone = withoutGaps(readBanglaDigits(typed)).replace(/^\+?880/, '0');
  return MOBILE.test(phone) || LANDLINE.test(phone) ? phone : null;
}

/** The digits to look for inside a standard phone, or null when the text is not a phone. */
export function toPhoneSearch(typed: string): string | null {
  const text = readBanglaDigits(typed.trim());
  if (!PHONE_SEARCH.test(text)) return null;
  const digits = withoutGaps(text)
    .replace(/^\+(88)?/, '')
    .replace(/^88(?=0)/, '');
  return digits || null;
}
