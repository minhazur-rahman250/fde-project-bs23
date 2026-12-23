import { createContext, use } from 'react';

/** Shows a result on the page with this address, and reads it out (UX-5). */
export type Announce = (text: string, path?: string) => void;

export const AnnounceContext = createContext<Announce>(() => undefined);
export const useAnnounce = () => use(AnnounceContext);
