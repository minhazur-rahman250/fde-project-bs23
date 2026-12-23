import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Check, MAX_INT, ToNumber, wholeNumber } from './fields.js';

export const MAX_PAGE_SIZE = 100;

export class PageQuery {
  @ApiPropertyOptional({ type: 'integer', minimum: 1, default: 1 })
  @ToNumber()
  @Check(wholeNumber(1, MAX_INT))
  page: number = 1;

  @ApiPropertyOptional({ type: 'integer', minimum: 1, maximum: MAX_PAGE_SIZE, default: 20 })
  @ToNumber()
  @Check(wholeNumber(1, MAX_PAGE_SIZE))
  pageSize: number = 20;
}

export class PageView {
  @ApiProperty({ type: 'integer', example: 1 })
  page!: number;

  @ApiProperty({ type: 'integer', example: 20 })
  pageSize!: number;

  @ApiProperty({ type: 'integer', description: 'Everything that matches, on every page' })
  total!: number;
}

export interface Paging {
  page: number;
  pageSize: number;
}

export const offsetOf = ({ page, pageSize }: Paging): number => (page - 1) * pageSize;
