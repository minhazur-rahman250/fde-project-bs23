import { useOutletContext } from 'react-router';
import type { User } from '../api/types.js';

/** The signed-in user; the layout gives it to every page inside. */
export const useUser = (): User => useOutletContext<User>();

export const useIsDirector = (): boolean => useUser().role === 'DIRECTOR';
