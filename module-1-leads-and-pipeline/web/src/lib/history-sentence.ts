import type { HistoryEntry } from '../api/types.js';
import { formatTime } from './format.js';
import { reasonText, STEP_LABELS } from './labels.js';

/** One history entry in words, such as "Karim moved Rina to Proposal sent, 3 Dec, 11:20". */
export function historySentence(entry: HistoryEntry, leadName: string, now: Date): string {
  const { actor, toStep, lostReason, lostReasonText, fromSalesperson, toSalesperson } = entry;
  const time = formatTime(entry.happenedAt, now);
  if (!toStep) {
    const people = `from ${fromSalesperson?.name} to ${toSalesperson?.name}`;
    return `${actor.name} gave ${leadName} ${people}, ${time}`;
  }
  const move = `${actor.name} moved ${leadName} to ${STEP_LABELS[toStep]}, ${time}`;
  return lostReason ? `${move}. Reason: ${reasonText(lostReason, lostReasonText)}` : move;
}
