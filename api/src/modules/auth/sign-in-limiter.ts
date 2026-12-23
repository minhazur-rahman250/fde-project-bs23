import { createHash } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { Clock } from '../../platform/clock.js';

const WINDOW_MS = 15 * 60_000;
const MAX_WRONG = 5;

interface Tries {
  startedAt: number;
  count: number;
}

/**
 * After 5 wrong tries for an email within 15 minutes, blocks it for 15 minutes. A try is counted
 * before the password is checked, so many tries at once cannot slip past the limit.
 */
@Injectable()
export class SignInLimiter {
  private readonly tries = new Map<string, Tries>();

  constructor(private readonly clock: Clock) {}

  /** Counts a try; false when the email is blocked. */
  begin(email: string): boolean {
    const now = this.clock.now().getTime();
    this.forgetOld(now);
    const key = keyOf(email);
    const tries = this.tries.get(key) ?? { startedAt: now, count: 0 };
    if (tries.count >= MAX_WRONG) return false;
    tries.count++;
    // The block runs from the last counted try.
    if (tries.count === MAX_WRONG) tries.startedAt = now;
    this.tries.set(key, tries);
    return true;
  }

  succeeded(email: string): void {
    this.tries.delete(keyOf(email));
  }

  private forgetOld(now: number): void {
    for (const [key, tries] of this.tries) {
      if (now - tries.startedAt >= WINDOW_MS) this.tries.delete(key);
    }
  }
}

const keyOf = (email: string) => createHash('sha256').update(email).digest('hex');
