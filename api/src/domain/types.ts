/** A calendar date written YYYY-MM-DD, judged in Asia/Dhaka. */
export type LocalDate = string;

export const ROLES = ['employee', 'line_manager', 'hr_officer'] as const;
export type Role = (typeof ROLES)[number];

export const REQUEST_STATUSES = ['pending', 'approved', 'rejected', 'cancelled'] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export interface FieldError {
  field: string;
  message: string;
}

export interface YearPart {
  year: number;
  workingDays: number;
}

export interface YearUsage {
  year: number;
  yearlyDays: number;
  approvedDays: number;
  pendingDays: number;
}

export interface DateRange {
  start: LocalDate;
  end: LocalDate;
}
