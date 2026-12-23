import { ApiPropertyOptional } from '@nestjs/swagger';
import { Check, ToNumber, wholeNumber } from './validation.js';

export class PageQuery {
  @ApiPropertyOptional({ type: 'integer', minimum: 1, default: 1 })
  @ToNumber()
  @Check(wholeNumber(1, 1_000_000, 'Enter a page number of 1 or more.'))
  page: number = 1;

  @ApiPropertyOptional({ type: 'integer', minimum: 1, maximum: 100, default: 20 })
  @ToNumber()
  @Check(wholeNumber(1, 100, 'Enter a page size from 1 to 100.'))
  page_size: number = 20;
}

export interface Paging {
  limit: number;
  offset: number;
}

export interface Found<T> {
  items: T[];
  total: number;
}

export const pagingOf = (query: PageQuery): Paging => ({
  limit: query.page_size,
  offset: (query.page - 1) * query.page_size,
});

export const pageOf = <T, U>(query: PageQuery, found: Found<T>, view: (item: T) => U) => ({
  items: found.items.map(view),
  page: query.page,
  page_size: query.page_size,
  total: found.total,
});
