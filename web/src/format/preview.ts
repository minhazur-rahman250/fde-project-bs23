import type { Preview } from '../api/types';
import { count } from './words';

export interface PreviewLine {
  text: string;
  short: boolean;
}

/** The cost of a request in words (APP-2, APP-4, APP-5). The API did the counting. */
export function previewLines({ working_days, parts }: Preview): PreviewLine[] {
  const total = count(working_days, 'working day');
  const left = (days: number) => `${count(days, 'day')} left after this`;
  const missing = (days: number) => `Not enough days: ${days} available`;

  const [only] = parts;
  if (parts.length === 1 && only) {
    return only.available_after >= 0
      ? [{ text: `${total} · ${left(only.available_after)}`, short: false }]
      : [
          { text: total, short: false },
          { text: missing(only.available_before), short: true },
        ];
  }
  const years = parts.map((part) => {
    const short = part.available_after < 0;
    const end = short ? missing(part.available_before) : left(part.available_after);
    return { text: `${part.year}: ${count(part.working_days, 'working day')} · ${end}`, short };
  });
  return [{ text: total, short: false }, ...years];
}
