import { dictionary } from '@zxcvbn-ts/language-common';

/** bcrypt reads no more than this from a password. */
export const MAX_PASSWORD_BYTES = 72;
const MIN_PASSWORD = 8;

const wellKnown = new Set(dictionary['passwords-common']);

/** Why a new password cannot be used, or null when it can (SR-10). */
export function passwordProblem(password: string): 'TOO_SHORT' | 'TOO_LONG' | 'WELL_KNOWN' | null {
  if ([...password].length < MIN_PASSWORD) return 'TOO_SHORT';
  if (Buffer.byteLength(password) > MAX_PASSWORD_BYTES) return 'TOO_LONG';
  return wellKnown.has(password.toLowerCase()) ? 'WELL_KNOWN' : null;
}
