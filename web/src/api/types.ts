import type { components, operations } from './schema';

type Schemas = components['schemas'];

export type LeaveRequest = Schemas['LeaveRequestView'];
export type LeaveType = Schemas['LeaveTypeView'];
export type Balance = Schemas['BalanceView'];
export type Employee = Schemas['EmployeeView'];
export type Team = Schemas['TeamView'];
export type Preview = Schemas['PreviewView'];
export type Session = Schemas['SignInView'];
export type User = Session['user'];
export type Role = User['role'];
export type RequestStatus = LeaveRequest['status'];
export type RequestSort = NonNullable<
  NonNullable<operations['listLeaveRequests']['parameters']['query']>['sort']
>;

export interface Page<T> {
  items: T[];
  page: number;
  page_size: number;
  total: number;
}
