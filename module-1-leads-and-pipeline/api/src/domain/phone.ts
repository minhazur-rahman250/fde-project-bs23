const STANDARD_PHONE = /^01[3-9]\d{8}$/;
const PHONE_SEARCH = /^\+?[\d\s-]*\d[\d\s-]*$/;
const BANGLA_ZERO = '০'.charCodeAt(0);

const readBanglaDigits = (text: string): string =>
  text.replace(/[০-৯]/g, (digit) => String(digit.charCodeAt(0) - BANGLA_ZERO));

const withoutGaps = (text: string): string => text.replace(/[\s-]/g, '');

/** The 11-digit phone, or null when it is not a Bangladesh mobile number (BR-01). */
export function toStandardPhone(typed: string): string | null {
  const phone = withoutGaps(readBanglaDigits(typed)).replace(/^\+?880/, '0');
  return STANDARD_PHONE.test(phone) ? phone : null;
}

/** The digits to look for inside a standard phone, or null when the text is not a phone. */
export function toPhoneSearch(typed: string): string | null {
  const text = readBanglaDigits(typed.trim());
  if (!PHONE_SEARCH.test(text)) return null;
  const digits = withoutGaps(text)
    .replace(/^\+(88)?/, '')
    .replace(/^88(?=01)/, '');
  return digits || null;
}
