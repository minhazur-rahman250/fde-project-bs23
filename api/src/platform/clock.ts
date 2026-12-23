import type { LocalDate } from '../domain/types.js';

/** Dhaka is UTC+6 all year (DATE-1). */
const DHAKA_OFFSET_MS = 6 * 3_600_000;

export const dhakaDate = (instant: Date): LocalDate =>
  new Date(instant.getTime() + DHAKA_OFFSET_MS).toISOString().slice(0, 10);

/** The only source of the current time; tests replace it with a FixedClock. */
export abstract class Clock {
  abstract now(): Date;

  today(): LocalDate {
    return dhakaDate(this.now());
  }
}

export class SystemClock extends Clock {
  now(): Date {
    return new Date();
  }
}

/** Always 10:00 in Dhaka on the given day, unless a test moves it. */
export class FixedClock extends Clock {
  private instant: Date;

  constructor(today: LocalDate) {
    super();
    this.instant = new Date(`${today}T04:00:00Z`);
  }

  now(): Date {
    return new Date(this.instant);
  }

  moveBy(milliseconds: number): void {
    this.instant = new Date(this.instant.getTime() + milliseconds);
  }
}
