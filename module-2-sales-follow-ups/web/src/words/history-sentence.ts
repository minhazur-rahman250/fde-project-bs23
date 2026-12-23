import type { HistoryEntry } from '../api/types.js';
import type { Words } from './words.js';

/** One history entry in words, such as "Rahim gave the school to Jamil, 12 Dec, 09:05". */
export const historySentence = (entry: HistoryEntry, lead: string, { t, time }: Words): string =>
  t(entry.kind, {
    actor: entry.actor.name,
    lead,
    time: time(entry.happenedAt),
    kind: entry.callKind ? t(`a${entry.callKind}`) : '',
    to: entry.to?.name ?? '',
  });

const CHANGED = { name: 'changedName', phone: 'changedPhone', note: 'changedNote' } as const;

/** What belongs under the sentence: the time of a call, and what an edit changed. */
export function historyDetails(entry: HistoryEntry, { t, dayAndTime }: Words): string[] {
  const { dueAt, oldDueAt, changes } = entry;
  if (dueAt && oldDueAt) {
    return [t('movedTo', { due: dayAndTime(dueAt), old: dayAndTime(oldDueAt) })];
  }
  if (dueAt) return [t('plannedFor', { due: dayAndTime(dueAt) })];
  return (changes ?? []).map(({ field, from, to }) =>
    t(CHANGED[field as keyof typeof CHANGED], { from, to }),
  );
}
