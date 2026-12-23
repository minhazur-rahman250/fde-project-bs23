import {
  keepPreviousData,
  QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
  type MutateOptions,
} from '@tanstack/react-query';
import { useRef } from 'react';
import type { CallsView, LeadsView } from '../lib/views.js';
import { ApiError, call } from './client.js';
import type { LeadEdit, MoveCall, NewCall, NewLead, NewSalesperson } from './types.js';

/** A failed read is tried once more, unless the API gave a clear refusal. */
const mayRetry = (failures: number, error: Error): boolean =>
  failures < 1 && !(error instanceof ApiError && error.status >= 400 && error.status < 500);

export const createQueryClient = (): QueryClient =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: mayRetry, retryDelay: 500, networkMode: 'always' },
      mutations: { retry: false, networkMode: 'always' },
    },
  });

const inPath = (id: string) => ({ params: { path: { id } } });

export const useMe = () =>
  useQuery({ queryKey: ['me'], queryFn: () => call((api) => api.GET('/me')) });

export const useCalls = ({ list, salespersonId, page }: CallsView) =>
  useQuery({
    queryKey: ['calls', list, salespersonId, page],
    queryFn: () =>
      call((api) =>
        api.GET('/calls', {
          params: {
            query: { list: list ?? 'TODAY', salespersonId: salespersonId ?? undefined, page },
          },
        }),
      ),
    placeholderData: keepPreviousData,
  });

export const useNumbers = () =>
  useQuery({ queryKey: ['numbers'], queryFn: () => call((api) => api.GET('/numbers')) });

/** Only the manager may ask for this list. */
export const useSalespeople = (enabled = true) =>
  useQuery({
    queryKey: ['salespeople'],
    queryFn: () => call((api) => api.GET('/salespeople')),
    enabled,
  });

export const useLeads = ({ q, salespersonId, page }: LeadsView) =>
  useQuery({
    queryKey: ['leads', q, salespersonId, page],
    queryFn: () =>
      call((api) =>
        api.GET('/leads', {
          params: {
            query: { q: q || undefined, salespersonId: salespersonId ?? undefined, page },
          },
        }),
      ),
    placeholderData: keepPreviousData,
  });

export const useLead = (id: string) =>
  useQuery({
    queryKey: ['lead', id],
    queryFn: () => call((api) => api.GET('/leads/{id}', inPath(id))),
  });

const partOf = (id: string, page: number) => ({
  params: { path: { id }, query: { page } },
});

export const useCallsOfLead = (id: string, page: number) =>
  useQuery({
    queryKey: ['lead', id, 'calls', page],
    queryFn: () => call((api) => api.GET('/leads/{id}/calls', partOf(id, page))),
    placeholderData: keepPreviousData,
  });

export const useHistory = (id: string, page: number) =>
  useQuery({
    queryKey: ['lead', id, 'history', page],
    queryFn: () => call((api) => api.GET('/leads/{id}/history', partOf(id, page))),
    placeholderData: keepPreviousData,
  });

/**
 * A change. A second press is ignored while the first is on its way. Afterwards everything shown
 * is loaded again, also when it was refused.
 */
function useChange<Input, Output>(send: (input: Input) => Promise<Output>) {
  const queries = useQueryClient();
  const isOnItsWay = useRef(false);
  const change = useMutation<Output, ApiError, Input>({
    mutationFn: send,
    onSettled: () => {
      isOnItsWay.current = false;
      void queries.invalidateQueries();
    },
  });
  const mutate = (input: Input, options?: MutateOptions<Output, ApiError, Input>) => {
    if (isOnItsWay.current) return;
    isOnItsWay.current = true;
    change.mutate(input, options);
  };
  return { ...change, mutate };
}

export const useSaveLead = () =>
  useChange((body: NewLead) => call((api) => api.POST('/leads', { body })));

export const useEditLead = (id: string) =>
  useChange((body: LeadEdit) => call((api) => api.PATCH('/leads/{id}', { ...inPath(id), body })));

export const useHandOver = (id: string) =>
  useChange((salespersonId: string) =>
    call((api) => api.POST('/leads/{id}/hand-over', { ...inPath(id), body: { salespersonId } })),
  );

export const usePlanCall = (leadId: string) =>
  useChange((body: NewCall) =>
    call((api) => api.POST('/leads/{id}/calls', { ...inPath(leadId), body })),
  );

export const useMoveCall = (id: string) =>
  useChange((body: MoveCall) =>
    call((api) => api.POST('/calls/{id}/move', { ...inPath(id), body })),
  );

export const useFinishCall = (id: string) =>
  useChange((whatHappened: string) =>
    call((api) => api.POST('/calls/{id}/done', { ...inPath(id), body: { whatHappened } })),
  );

export const useCancelCall = (id: string) =>
  useChange((reason: string) =>
    call((api) => api.POST('/calls/{id}/cancel', { ...inPath(id), body: { reason } })),
  );

export const useAddSalesperson = () =>
  useChange((body: NewSalesperson) => call((api) => api.POST('/salespeople', { body })));

export const useSetActive = (id: string) =>
  useChange((active: boolean) =>
    call((api) =>
      active
        ? api.POST('/salespeople/{id}/activate', inPath(id))
        : api.POST('/salespeople/{id}/deactivate', inPath(id)),
    ),
  );

export const useChangePassword = () =>
  useChange((body: { presentPassword: string; newPassword: string }) =>
    call((api) => api.POST('/me/password', { body })),
  );

export const useStartTwoStep = () => useChange(() => call((api) => api.POST('/me/two-step')));

export const useTurnOnTwoStep = () =>
  useChange((code: string) => call((api) => api.POST('/me/two-step/confirm', { body: { code } })));

export const useTurnOffTwoStep = () =>
  useChange((code: string) => call((api) => api.POST('/me/two-step/turn-off', { body: { code } })));
