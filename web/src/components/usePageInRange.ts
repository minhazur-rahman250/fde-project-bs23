import { useEffect } from 'react';
import { pageCount } from '../lists/view';

/** When a page has become empty, opens the last page that has rows (LST-1). */
export function usePageInRange(
  page: number,
  data: { items: unknown[]; total: number } | undefined,
  open: (page: number) => void,
): boolean {
  const last = pageCount(data?.total ?? 0);
  const beyond = data !== undefined && data.items.length === 0 && data.total > 0;
  useEffect(() => {
    if (beyond && page > last) open(last);
  });
  return beyond;
}
