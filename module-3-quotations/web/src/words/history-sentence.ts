import type { HistoryEntry } from '../api/types.js';
import type { Words } from './words.js';

/** One history entry in words, such as "Farida approved version 1, 2 Dec, 09:05". */
export const historySentence = (entry: HistoryEntry, { t, number, time }: Words): string =>
  t(`did.${entry.kind}`, {
    actor: entry.actor?.name ?? '',
    version: entry.quotation ? number(entry.quotation.number) : '',
    time: time(entry.happenedAt),
  });

const FIELDS = {
  customer: 'customer',
  phone: 'phone',
  note: 'noteOfDeal',
  expectedAmount: 'expectedAmount',
} as const;

/** What an entry changed: the fields of a deal, or the quantities of a quotation's products. */
export function historyDetails(entry: HistoryEntry, { t, number, money }: Words): string[] {
  return (entry.changes ?? []).map(({ field, from, to }) => {
    if (entry.kind === 'QUOTATION_CHANGED') {
      const quantities = { from: number(Number(from)), to: number(Number(to)) };
      return t('changed', { field, ...quantities });
    }
    const name = t(FIELDS[field as keyof typeof FIELDS]);
    if (field !== 'expectedAmount') return t('changed', { field: name, from, to });
    return t('changed', { field: name, from: money(Number(from)), to: money(Number(to)) });
  });
}
