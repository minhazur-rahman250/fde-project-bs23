import { Injectable } from '@nestjs/common';
import { Clock } from '../common/clock.js';

const MAX_TRIES = 5;
const PERIOD_MS = 15 * 60 * 1000;
const MAX_EMAILS = 10_000;

/** Counts wrong sign-ins for each email, in memory (SR-41). */
@Injectable()
export class SignInLimiter {
  /** In the order of the first try, because an entry is added once and never moved. */
  private readonly tries = new Map<string, { since: number; count: number }>();

  constructor(private readonly clock: Clock) {}

  /**
   * Counts a try and says whether it may go on. It is counted before the password is compared, so
   * guesses sent together cannot slip past.
   */
  allow(email: string): boolean {
    const now = this.clock.now().getTime();
    const entry = this.tries.get(email);
    if (entry && now - entry.since < PERIOD_MS) {
      if (entry.count >= MAX_TRIES) return false;
      entry.count += 1;
      return true;
    }
    this.tries.delete(email);
    if (this.tries.size >= MAX_EMAILS) this.tries.delete(this.tries.keys().next().value!);
    this.tries.set(email, { since: now, count: 1 });
    return true;
  }

  clear(email: string): void {
    this.tries.delete(email);
  }
}
