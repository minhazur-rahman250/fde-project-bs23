import {
  keepPreviousData,
  QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
  type MutateOptions,
} from '@tanstack/react-query';
import { useRef } from 'react';
import type { ListView } from '../lib/list-view.js';
import { session } from '../lib/session.js';
import { ApiError, call } from './client.js';
import type { LeadEdit, Move, NewLead } from './types.js';

/** A failed read is tried once more, unless the API gave a clear refusal. */
const mayRetry = (failures: number, error: Error): boolean =>
  failures < 1 && !(error instanceof ApiError && error.status >= 400 && error.status < 500);

export function createQueryClient(): QueryClient {
  const queries = new QueryClient({
    defaultOptions: {
      queries: { retry: mayRetry, retryDelay: 500, networkMode: 'always' },
      mutations: { retry: false, networkMode: 'always' },
    },
  });
  // What one person loaded must not wait for the next one.
  session.subscribe(() => {
    if (!session.get()) queries.clear();
  });
  return queries;
}

const inPath = (id: string) => ({ params: { path: { id } } });

export const useLeads = ({ q, step, waiting, salespersonId, page }: ListView) =>
  useQuery({
    queryKey: ['leads', q, step, waiting, salespersonId, page],
    queryFn: () =>
      call((api) =>
        api.GET('/leads', {
          params: {
            query: {
              q: q || undefined,
              step: step ?? undefined,
              waiting: waiting ? 'true' : undefined,
              salespersonId: salespersonId ?? undefined,
              page,
            },
          },
        }),
      ),
    placeholderData: keepPreviousData,
  });

export const useStepTotals = () =>
  useQuery({ queryKey: ['pipeline'], queryFn: () => call((api) => api.GET('/pipeline')) });

/** Only the owner may ask for this list. */
export const useSalespeople = (enabled: boolean) =>
  useQuery({
    queryKey: ['salespeople'],
    queryFn: () => call((api) => api.GET('/salespeople')),
    enabled,
  });

export const useLead = (id: string) =>
  useQuery({
    queryKey: ['lead', id],
    queryFn: () => call((api) => api.GET('/leads/{id}', inPath(id))),
  });

export const useHistory = (id: string) =>
  useQuery({
    queryKey: ['history', id],
    queryFn: () => call((api) => api.GET('/leads/{id}/history', inPath(id))),
  });

/**
 * A change to a lead. A second press is ignored while the first is on its way. Afterwards everything shown is loaded again, also when it was refused.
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

export const useMoveLead = (id: string) =>
  useChange((body: Move) => call((api) => api.POST('/leads/{id}/step', { ...inPath(id), body })));

export const useHandOver = (id: string) =>
  useChange((salespersonId: string) =>
    call((api) => api.POST('/leads/{id}/hand-over', { ...inPath(id), body: { salespersonId } })),
  );

export const signIn = (email: string, password: string) =>
  call((api) => api.POST('/auth/login', { body: { email, password } }));
