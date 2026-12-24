import { Controller, Get, Module, Query } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiProperty,
  ApiPropertyOptional,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { OnlyFor } from '../common/access.js';
import { Clock } from '../common/clock.js';
import { Check, checkFields, ifSent, textLike } from '../common/fields.js';
import { ApiSignedIn } from '../common/openapi.js';
import { DealsRepository } from '../database/deals.repository.js';
import { isMonth, monthOf } from '../domain/dhaka.js';

export class MonthQuery {
  @ApiPropertyOptional({ example: '2026-12', description: 'A Dhaka month; now when left out' })
  @Check(ifSent(textLike(isMonth, 'NOT_A_MONTH')))
  month?: string;
}

export class NumbersView {
  @ApiProperty({ example: '2026-12' })
  month!: string;

  @ApiProperty({ type: 'integer', description: 'Deals won in the month' })
  won!: number;

  @ApiProperty({ type: 'integer', description: 'Their accepted quotations together, whole taka' })
  total!: number;

  @ApiProperty({ type: 'integer', description: 'Quotations sent in the month' })
  sent!: number;

  @ApiProperty({ type: 'integer', description: 'How many of those are accepted now' })
  accepted!: number;
}

@ApiTags('Numbers')
@Controller('numbers')
export class NumbersController {
  constructor(
    private readonly deals: DealsRepository,
    private readonly clock: Clock,
  ) {}

  @ApiOperation({ summary: 'What was sold in a month, and how many quotations were accepted' })
  @Get()
  @OnlyFor('DIRECTOR')
  @ApiQuery({ type: MonthQuery })
  @ApiOkResponse({ type: NumbersView })
  @ApiSignedIn(403, 422)
  async monthNumbers(@Query() query: unknown): Promise<NumbersView> {
    const month = (await checkFields(MonthQuery, query)).month ?? monthOf(this.clock.now());
    return { month, ...(await this.deals.numbers(month)) };
  }
}

@Module({ controllers: [NumbersController] })
export class NumbersModule {}
