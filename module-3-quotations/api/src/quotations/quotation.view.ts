import { ApiProperty } from '@nestjs/swagger';
import { PageView } from '../common/paging.js';
import { PersonView } from '../common/user.view.js';
import type { Line, QuotationWithLines } from '../database/quotations.repository.js';
import { needsApproval, statusNow } from '../domain/quotations.js';
import { QUOTATION_STATUSES, type QuotationStatus } from '../domain/types.js';

export const STATUS = { enum: QUOTATION_STATUSES, enumName: 'QuotationStatus' };
const NO_DATE = { type: String, format: 'date-time', nullable: true } as const;

export class LineView implements Line {
  @ApiProperty({ format: 'uuid' })
  productId!: string;

  @ApiProperty({ example: 'Sofa', description: 'As it was when the product was put in' })
  name!: string;

  @ApiProperty({ type: 'integer', example: 60_000, description: 'As it was then, in whole taka' })
  price!: number;

  @ApiProperty({ type: 'integer', example: 1 })
  quantity!: number;
}

export class QuotationView {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ type: 'integer', example: 1, description: 'Counts from 1 in each deal' })
  number!: number;

  @ApiProperty(STATUS)
  status!: QuotationStatus;

  @ApiProperty({ type: 'integer', example: 63_000, description: 'Whole taka' })
  total!: number;

  @ApiProperty({ type: 'integer', description: 'Send it back with a step or a change' })
  version!: number;

  @ApiProperty({ type: [LineView] })
  lines!: LineView[];

  @ApiProperty({ description: 'Above the limit, not approved, and not sent yet' })
  needsApproval!: boolean;

  @ApiProperty({ ...NO_DATE, description: 'While it waits for the director' })
  askedAt!: Date | null;

  @ApiProperty({ type: PersonView, nullable: true })
  approvedBy!: PersonView | null;

  @ApiProperty(NO_DATE)
  approvedAt!: Date | null;

  @ApiProperty({ type: String, nullable: true, description: 'Why it was sent back' })
  directorComment!: string | null;

  @ApiProperty(NO_DATE)
  sentAt!: Date | null;

  @ApiProperty({ ...NO_DATE, description: 'The last moment it can be accepted' })
  validUntil!: Date | null;

  @ApiProperty({ ...NO_DATE, description: 'When it was answered, replaced, cancelled or expired' })
  closedAt!: Date | null;

  @ApiProperty()
  createdAt!: Date;
}

export class WaitingDealView {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Mr Hasan' })
  customer!: string;
}

export class WaitingView {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ type: 'integer', example: 1 })
  number!: number;

  @ApiProperty({ type: 'integer', example: 1_20_000 })
  total!: number;

  @ApiProperty()
  askedAt!: Date;

  @ApiProperty()
  deal!: WaitingDealView;

  @ApiProperty()
  salesperson!: PersonView;
}

export class WaitingPageView extends PageView {
  @ApiProperty({ type: [WaitingView] })
  items!: WaitingView[];
}

export function toQuotationView(quotation: QuotationWithLines, now: Date): QuotationView {
  const { id, number, total, version, lines, askedAt, approvedBy, approvedAt } = quotation;
  const { directorComment, sentAt, validUntil, createdAt } = quotation;
  const status = statusNow(quotation, now);
  const isBeforeSending = status === 'DRAFT' || status === 'WAITING';
  return {
    id,
    number,
    status,
    total,
    version,
    lines,
    needsApproval: isBeforeSending && needsApproval(total) && !approvedAt,
    askedAt,
    approvedBy,
    approvedAt,
    directorComment,
    sentAt,
    validUntil,
    closedAt: status === 'EXPIRED' ? validUntil : quotation.closedAt,
    createdAt,
  };
}
