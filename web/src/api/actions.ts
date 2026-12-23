import { answer, api, ApiFailure } from './client';
import type { LeaveRequest } from './types';

export interface ActionEffects {
  /** The request as it is now, after a refusal (ERR-8). */
  onChanged: (request: LeaveRequest) => void;
  /** The request is no longer in this person's scope (ERR-5). */
  onGone: () => void;
}

/** Sends an action on a request; after a refusal the screen learns what the request is now. */
export async function act<T>(
  id: number,
  call: Parameters<typeof answer<T>>[0],
  { onChanged, onGone }: ActionEffects,
): Promise<T> {
  try {
    return await answer(call);
  } catch (error) {
    const status = error instanceof ApiFailure ? error.status : 0;
    if (status === 409) {
      const path = { params: { path: { id } } };
      await answer(api.GET('/leave-requests/{id}', path)).then(onChanged, () => undefined);
    }
    if (status === 404) onGone();
    throw error;
  }
}

export const GONE = 'This request is no longer available to you.';
