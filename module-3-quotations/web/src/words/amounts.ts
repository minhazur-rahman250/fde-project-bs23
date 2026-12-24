import { inDigits, type Language } from './dates.js';

/** A whole number with lakh and crore commas, such as 1,20,000. */
const withCommas = (value: number): string => String(value).replace(/\B(?=(\d{2})*\d{3}$)/g, ',');

/** Whole taka, such as ৳ 1,20,000. */
export const amountText = (taka: number, language: Language): string =>
  // The space does not break, so an amount stays on one line.
  `৳\u00a0${inDigits(withCommas(taka), language)}`;

const toPlainDigits = (text: string): string =>
  text.replace(/[০-৯]/g, (digit) => String(digit.charCodeAt(0) - '০'.charCodeAt(0)));

/**
 * The number somebody typed, such as 80,000 or ৳ ৮০,০০০. Nothing typed is NaN and anything else is
 * 0; the API refuses both, each with its own words.
 */
export function readNumber(text: string): number {
  const plain = toPlainDigits(text).replace(/[\s,৳]/g, '');
  if (!plain) return NaN;
  return /^\d{1,15}$/.test(plain) ? Number(plain) : 0;
}

/** The amount of a line; a quantity that cannot be read counts as nothing. */
export const lineAmount = (price: number, quantity: string): number =>
  price * (readNumber(quantity) || 0);
