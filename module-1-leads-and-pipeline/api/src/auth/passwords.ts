import bcrypt from 'bcryptjs';
import { MAX_PASSWORD_BYTES } from '../common/settings.js';

const COST = 12;
/** The hash of a random text, compared when no account has the email, to take the same time. */
const NOBODY = '$2b$12$4G0484D4hu.WcHPPEntaMePLfpbeOKi9HqmXaXyjAIWTL0n7lKBVy';

export const hashPassword = (password: string): Promise<string> => bcrypt.hash(password, COST);

export async function isPassword(typed: string, hash = NOBODY): Promise<boolean> {
  const matches = await bcrypt.compare(typed, hash);
  // bcrypt ignores the rest of a longer password, so it must not count as right.
  return matches && hash !== NOBODY && Buffer.byteLength(typed) <= MAX_PASSWORD_BYTES;
}
