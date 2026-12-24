import {
  keepPreviousData,
  QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
  type MutateOptions,
} from '@tanstack/react-query';
import { useRef } from 'react';
import type { DealsView } from '../lib/views.js';
import { ApiError, call } from './client.js';
import type {
  DealEdit,
  NewDeal,
  NewProduct,
  NewQuotation,
  ProductChange,
  WantedLine,
} from './types.js';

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

export const useDeals = ({ q, stage, wonIn, page }: DealsView) =>
  useQuery({
    queryKey: ['deals', q, stage, wonIn, page],
    queryFn: () =>
      call((api) =>
        api.GET('/deals', {
          params: {
            query: {
              q: q || undefined,
              stage: stage ?? undefined,
              wonIn: wonIn ?? undefined,
              page,
            },
          },
        }),
      ),
    placeholderData: keepPreviousData,
  });

export const useDeal = (id: string) =>
  useQuery({
    queryKey: ['deal', id],
    queryFn: () => call((api) => api.GET('/deals/{id}', inPath(id))),
  });

const partOf = (id: string, page: number) => ({
  params: { path: { id }, query: { page } },
});

export const useHistory = (id: string, page: number) =>
  useQuery({
    queryKey: ['deal', id, 'history', page],
    queryFn: () => call((api) => api.GET('/deals/{id}/history', partOf(id, page))),
    placeholderData: keepPreviousData,
  });

interface ProductsView {
  q: string;
  page: number;
  onlyListed: boolean;
}

export const useProducts = ({ q, page, onlyListed }: ProductsView) =>
  useQuery({
    queryKey: ['products', q, page, onlyListed],
    queryFn: () =>
      call((api) =>
        api.GET('/products', {
          params: { query: { q: q || undefined, page, onlyListed: onlyListed ? 'true' : 'false' } },
        }),
      ),
    placeholderData: keepPreviousData,
  });

export const usePriceHistory = (id: string, page: number) =>
  useQuery({
    queryKey: ['products', id, 'history', page],
    queryFn: () => call((api) => api.GET('/products/{id}/history', partOf(id, page))),
    placeholderData: keepPreviousData,
  });

export const useNumbers = (month: string) =>
  useQuery({
    queryKey: ['numbers', month],
    queryFn: () => call((api) => api.GET('/numbers', { params: { query: { month } } })),
    placeholderData: keepPreviousData,
  });

export const useWaiting = (page: number) =>
  useQuery({
    queryKey: ['waiting', page],
    queryFn: () => call((api) => api.GET('/quotations/waiting', { params: { query: { page } } })),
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

export const useSaveDeal = () =>
  useChange((body: NewDeal) => call((api) => api.POST('/deals', { body })));

export const useEditDeal = (id: string) =>
  useChange((body: DealEdit) => call((api) => api.PATCH('/deals/{id}', { ...inPath(id), body })));

export const useLoseDeal = (id: string) =>
  useChange((reason: string) =>
    call((api) => api.POST('/deals/{id}/lost', { ...inPath(id), body: { reason } })),
  );

export const useMakeQuotation = (dealId: string) =>
  useChange((body: NewQuotation) =>
    call((api) => api.POST('/deals/{id}/quotations', { ...inPath(dealId), body })),
  );

export const useChangeQuotation = () =>
  useChange(({ id, ...body }: { id: string; version: number; lines: WantedLine[] }) =>
    call((api) => api.PUT('/quotations/{id}/lines', { ...inPath(id), body })),
  );

/** The steps that need no words. The version tells which content the person has seen. */
export type Step = 'ask' | 'take-back' | 'approve' | 'send' | 'accept' | 'reject';

export const useStep = ({ id, version }: { id: string; version: number }) =>
  useChange((step: Step) =>
    call((api) => {
      switch (step) {
        case 'ask':
        case 'approve':
        case 'send':
          return api.POST(`/quotations/{id}/${step}`, { ...inPath(id), body: { version } });
        default:
          return api.POST(`/quotations/{id}/${step}`, inPath(id));
      }
    }),
  );

export const useSendBack = ({ id, version }: { id: string; version: number }) =>
  useChange((comment: string) =>
    call((api) =>
      api.POST('/quotations/{id}/send-back', { ...inPath(id), body: { version, comment } }),
    ),
  );

export const useAddProduct = () =>
  useChange((body: NewProduct) => call((api) => api.POST('/products', { body })));

export const useChangeProduct = (id: string) =>
  useChange((body: ProductChange) =>
    call((api) => api.PATCH('/products/{id}', { ...inPath(id), body })),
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
