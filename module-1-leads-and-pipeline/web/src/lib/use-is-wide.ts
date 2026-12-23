import { useSyncExternalStore } from 'react';

const wide = window.matchMedia('(min-width: 641px)');

function subscribe(listener: () => void): () => void {
  wide.addEventListener('change', listener);
  return () => wide.removeEventListener('change', listener);
}

/** Whether the screen has room for a table. */
export const useIsWide = (): boolean => useSyncExternalStore(subscribe, () => wide.matches);
