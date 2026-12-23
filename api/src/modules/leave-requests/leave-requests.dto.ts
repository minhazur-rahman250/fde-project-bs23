import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  REQUEST_SORTS,
  type RequestRecord,
  type RequestSort,
} from '../../database/repositories/requests.repository.js';
import { REQUEST_STATUSES, type RequestStatus } from '../../domain/types.js';
import { PageQuery } from '../../platform/paging.js';
import {
  calendarDate,
  Check,
  oneOf,
  optional,
  recordId,
  text,
  ToNumber,
  Trim,
} from '../../platform/validation.js';
import { NamedView } from '../employees/employees.dto.js';

export class PreviewDto {
  @ApiProperty({ example: 1 })
  @Check(recordId('Choose a leave type.'))
  leave_type_id!: number;

  @ApiProperty({ example: '2027-01-07', format: 'date' })
  @Check(calendarDate('Enter a start date.'))
  start_date!: string;

  @ApiProperty({ example: '2027-01-11', format: 'date' })
  @Check(calendarDate('Enter an end date.'))
  end_date!: string;
}

export class CreateLeaveRequestDto extends PreviewDto {
  @ApiProperty({ example: 'বোনের বিয়ে', maxLength: 500 })
  @Trim()
  @Check(text(500, 'Enter a reason.', 'The reason can be at most 500 characters.'))
  reason!: string;
}

export class StatusQuery extends PageQuery {
  @ApiPropertyOptional({ enum: REQUEST_STATUSES })
  @Check(optional(oneOf(REQUEST_STATUSES, 'Choose a valid status.')))
  status?: RequestStatus;
}

export class ListRequestsQuery extends StatusQuery {
  @ApiPropertyOptional({ type: 'integer' })
  @ToNumber()
  @Check(optional(recordId('Choose a leave type.')))
  leave_type_id?: number;

  @ApiPropertyOptional({ format: 'date', description: 'Requests with a day on or after this' })
  @Check(optional(calendarDate('Enter a date as YYYY-MM-DD.')))
  from?: string;

  @ApiPropertyOptional({ format: 'date', description: 'Requests with a day on or before this' })
  @Check(optional(calendarDate('Enter a date as YYYY-MM-DD.')))
  to?: string;

  @ApiPropertyOptional({ enum: REQUEST_SORTS, default: '-created_at' })
  @Check(oneOf(REQUEST_SORTS, 'Choose a valid sort.'))
  sort: RequestSort = '-created_at';

  @ApiPropertyOptional({ enum: ['true', 'false'], description: 'true gives only my own' })
  @Check(optional(oneOf(['true', 'false'], 'Use true or false.')))
  mine?: 'true' | 'false';

  @ApiPropertyOptional({ maxLength: 100, description: 'Part of the employee name' })
  @Trim()
  @Check(optional(text(100, 'Enter 1 to 100 characters to search.')))
  q?: string;
}

export class YearPartView {
  @ApiProperty({ example: 2027 })
  year!: number;

  @ApiProperty({ example: 3 })
  working_days!: number;
}

export class PreviewPartView extends YearPartView {
  @ApiProperty({ example: 10 })
  available_before!: number;

  @ApiProperty({ example: 7, description: 'Below zero when there are not enough days' })
  available_after!: number;
}

export class PreviewView {
  @ApiProperty({ example: 3 })
  working_days!: number;

  @ApiProperty({ type: [PreviewPartView] })
  parts!: PreviewPartView[];
}

export class DecisionView {
  @ApiProperty({ enum: ['approved', 'rejected'] })
  outcome!: 'approved' | 'rejected';

  @ApiProperty({ type: NamedView, example: { id: 2, name: 'Kamal Hossain' } })
  decider!: NamedView;

  @ApiProperty({ type: String, nullable: true })
  comment!: string | null;

  @ApiProperty({ example: '2026-12-22T04:00:00.000Z', format: 'date-time' })
  decided_at!: string;
}

export class LeaveRequestView {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ type: NamedView, example: { id: 4, name: 'শিরিন আক্তার' } })
  employee!: NamedView;

  @ApiProperty({ type: NamedView, example: { id: 1, name: 'Casual' } })
  leave_type!: NamedView;

  @ApiProperty({ example: '2027-01-07', format: 'date' })
  start_date!: string;

  @ApiProperty({ example: '2027-01-11', format: 'date' })
  end_date!: string;

  @ApiProperty({ example: 3 })
  working_days!: number;

  @ApiProperty({ type: [YearPartView] })
  parts!: YearPartView[];

  @ApiProperty({ example: 'বোনের বিয়ে' })
  reason!: string;

  @ApiProperty({ enum: REQUEST_STATUSES })
  status!: RequestStatus;

  @ApiProperty({ example: '2026-12-22T04:00:00.000Z', format: 'date-time' })
  created_at!: string;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  cancelled_at!: string | null;

  @ApiProperty({ type: DecisionView, nullable: true })
  decision!: DecisionView | null;
}

export const requestView = (request: RequestRecord): LeaveRequestView => ({
  id: request.id,
  employee: { id: request.employee.id, name: request.employee.name },
  leave_type: request.leaveType,
  start_date: request.startDate,
  end_date: request.endDate,
  working_days: request.workingDays,
  parts: request.parts.map((part) => ({ year: part.year, working_days: part.workingDays })),
  reason: request.reason,
  status: request.status,
  created_at: request.createdAt.toISOString(),
  cancelled_at: request.cancelledAt?.toISOString() ?? null,
  decision: request.decision && {
    outcome: request.decision.outcome,
    decider: request.decision.decider,
    comment: request.decision.comment,
    decided_at: request.decision.decidedAt.toISOString(),
  },
});
