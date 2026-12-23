import { isClosed } from './steps.js';
import type { Step } from './types.js';

const WAITING_DAYS = 7;
const DAY = 24 * 60 * 60 * 1000;
/** Bangladesh is 6 hours ahead of UTC all year. */
const DHAKA_OFFSET = 6 * 60 * 60 * 1000;

const dhakaDay = (time: Date): number => Math.floor((time.getTime() + DHAKA_OFFSET) / DAY);

/** An open lead last touched before this moment is Waiting. */
export const waitingLimit = (now: Date): Date =>
  new Date((dhakaDay(now) - WAITING_DAYS + 1) * DAY - DHAKA_OFFSET);

/** Whether an open lead was last touched 7 or more Dhaka days ago (BR-05). */
export const isWaiting = (step: Step, lastTouched: Date, now: Date): boolean =>
  !isClosed(step) && lastTouched < waitingLimit(now);
