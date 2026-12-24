import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  hkdfSync,
  randomBytes,
  timingSafeEqual,
} from 'node:crypto';

const PERIOD_SECONDS = 30;
const DIGITS = 6;
const KEY_BYTES = 20;
/** The code before and after the present one are accepted too, for clocks that differ. */
const NEAR = [0, -1, 1];
const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export const newKey = (): Buffer => randomBytes(KEY_BYTES);

/** The form in which phone apps take a key. */
export function toBase32(key: Buffer): string {
  const bits = [...key].map((byte) => byte.toString(2).padStart(8, '0')).join('');
  return (bits.match(/.{1,5}/g) ?? [])
    .map((five) => BASE32[Number.parseInt(five.padEnd(5, '0'), 2)])
    .join('');
}

/** The code of one period of 30 seconds, as in RFC 6238. */
export function codeAt(key: Buffer, step: number, digits = DIGITS): string {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const hash = createHmac('sha1', key).update(counter).digest();
  const number = hash.readUInt32BE(hash.at(-1)! & 0xf) & 0x7fffffff;
  return String(number % 10 ** digits).padStart(digits, '0');
}

export const stepAt = (moment: Date): number =>
  Math.floor(moment.getTime() / 1000 / PERIOD_SECONDS);

/** The period a typed code belongs to, or null when it is wrong or too old. */
export function matchingStep(key: Buffer, code: string, now: Date): number | null {
  if (!/^\d{6}$/.test(code)) return null;
  const typed = Buffer.from(code);
  const steps = NEAR.map((near) => stepAt(now) + near);
  return steps.find((step) => timingSafeEqual(typed, Buffer.from(codeAt(key, step)))) ?? null;
}

const CIPHER = 'aes-256-gcm';
const IV_BYTES = 12;
const TAG_BYTES = 16;

/** Keeps the keys encrypted, so that a copy of the database is not enough to make codes. */
export class KeyBox {
  private readonly secret: Buffer;

  constructor(secret: string) {
    this.secret = Buffer.from(hkdfSync('sha256', secret, '', 'two-step keys', 32));
  }

  close(key: Buffer): string {
    const iv = randomBytes(IV_BYTES);
    const cipher = createCipheriv(CIPHER, this.secret, iv);
    const hidden = Buffer.concat([cipher.update(key), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), hidden]).toString('base64');
  }

  /** Fails when the text was altered or belongs to another secret. */
  open(text: string): Buffer {
    const all = Buffer.from(text, 'base64');
    const decipher = createDecipheriv(CIPHER, this.secret, all.subarray(0, IV_BYTES), {
      authTagLength: TAG_BYTES,
    });
    decipher.setAuthTag(all.subarray(IV_BYTES, IV_BYTES + TAG_BYTES));
    return Buffer.concat([decipher.update(all.subarray(IV_BYTES + TAG_BYTES)), decipher.final()]);
  }
}
