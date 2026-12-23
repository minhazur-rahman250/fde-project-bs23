import { QueryClient, queryOptions } from '@tanstack/react-query';
import { PAGE_SIZE, type ListView } from '../lists/view';
import { answer, api, ApiFailure } from './client';
import type { Employee, LeaveRequest, Page, RequestStatus } from './types';

/** Reading is tried once more when no answer came; sending never is (NFR-WEB-16). */
export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        networkMode: 'always',
        retry: (failures, error) =>
          failures < 1 && error instanceof ApiFailure && error.status === 0,
        retryDelay: 300,
      },
      mutations: { networkMode: 'always', retry: false },
    },
  });

export interface RequestSearch {
  view: ListView;
  mine: boolean;
  name: string;
}

export const requestsQuery = ({ view, mine, name }: RequestSearch) =>
  queryOptions({
    queryKey: ['requests', { view, mine, name }],
    queryFn: ({ signal }): Promise<Page<LeaveRequest>> =>
      answer(
        api.GET('/leave-requests', {
          signal,
          params: {
            query: {
              page: view.page,
              page_size: PAGE_SIZE,
              sort: view.sort,
              status: view.status || undefined,
              leave_type_id: view.leaveType ?? undefined,
              from: view.from || undefined,
              to: view.to || undefined,
              mine: mine ? 'true' : undefined,
              q: name || undefined,
            },
          },
        }),
      ),
  });

export const requestQuery = (id: number) =>
  queryOptions({
    queryKey: ['request', id],
    queryFn: ({ signal }) =>
      answer(api.GET('/leave-requests/{id}', { signal, params: { path: { id } } })),
  });

export const approvalsQuery = (status: RequestStatus | undefined, page: number) =>
  queryOptions({
    queryKey: ['approvals', { status, page }],
    queryFn: ({ signal }): Promise<Page<LeaveRequest>> =>
      answer(
        api.GET('/approvals', {
          signal,
          params: { query: { status, page, page_size: PAGE_SIZE } },
        }),
      ),
  });

export const leaveTypesQuery = (year?: number) =>
  queryOptions({
    queryKey: ['leave-types', year ?? 'this year'],
    queryFn: ({ signal }) =>
      answer(api.GET('/leave-types', { signal, params: { query: { year } } })),
  });

/** Without an employee, the signed-in person's own; without a year, this year in Dhaka. */
export const balancesQuery = (employeeId?: number, year?: number) =>
  queryOptions({
    queryKey: ['balances', employeeId ?? 'mine', year ?? 'this year'],
    queryFn: ({ signal }) =>
      employeeId === undefined
        ? answer(api.GET('/me/balances', { signal, params: { query: { year } } }))
        : answer(
            api.GET('/employees/{id}/balances', {
              signal,
              params: { path: { id: employeeId }, query: { year } },
            }),
          ),
  });

const employeesPage = (
  query: { q?: string; page: number; page_size: number },
  signal: AbortSignal,
): Promise<Page<Employee>> => answer(api.GET('/employees', { signal, params: { query } }));

export const employeesQuery = (name: string, page: number) =>
  queryOptions({
    queryKey: ['employees', { name, page }],
    queryFn: ({ signal }) =>
      employeesPage({ q: name || undefined, page, page_size: PAGE_SIZE }, signal),
  });

/** Every line manager. The API has no filter for a role, so all pages are read. */
export const lineManagersQuery = queryOptions({
  queryKey: ['employees', 'line managers'],
  queryFn: async ({ signal }) => {
    const size = 100;
    const everyone: Employee[] = [];
    for (let page = 1; ; page++) {
      const { items, total } = await employeesPage({ page, page_size: size }, signal);
      everyone.push(...items);
      if (page * size >= total) break;
    }
    return everyone.filter((person) => person.role === 'line_manager');
  },
});

export const teamsQuery = queryOptions({
  queryKey: ['teams'],
  queryFn: ({ signal }) => answer(api.GET('/teams', { signal })),
});
