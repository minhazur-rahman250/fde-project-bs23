import { Controller, Get, Injectable, Module, Param, Query } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiProperty,
  ApiPropertyOptional,
  ApiTags,
} from '@nestjs/swagger';
import { Database } from '../../database/database.js';
import { LeaveTypesRepository } from '../../database/repositories/leave-types.repository.js';
import { PeopleRepository } from '../../database/repositories/people.repository.js';
import { availableDays, balanceDays } from '../../domain/balance.js';
import { yearOf } from '../../domain/dates.js';
import { Clock } from '../../platform/clock.js';
import { notFound } from '../../platform/errors.js';
import { ApiSignedIn } from '../../platform/openapi.js';
import { Check, IdPipe, optional, ToNumber, wholeNumber } from '../../platform/validation.js';
import { CurrentCaller, type Caller } from '../auth/caller.js';
import { ScopeService } from '../auth/scope.service.js';
import { NamedView } from '../employees/employees.dto.js';

export class BalancesQuery {
  @ApiPropertyOptional({ type: 'integer', example: 2027, description: 'This year if left out' })
  @ToNumber()
  @Check(optional(wholeNumber(2000, 2100, 'Enter a year from 2000 to 2100.')))
  year?: number;
}

export class BalanceView {
  @ApiProperty({ type: NamedView, example: { id: 1, name: 'Casual' } })
  leave_type!: NamedView;

  @ApiProperty({ example: 2027 })
  year!: number;

  @ApiProperty({ example: 10 })
  yearly_days!: number;

  @ApiProperty({ example: 3 })
  approved!: number;

  @ApiProperty({ example: 2 })
  pending!: number;

  @ApiProperty({ example: 7, description: 'Yearly days minus approved days' })
  balance!: number;

  @ApiProperty({ example: 5, description: 'Balance minus pending days' })
  available!: number;
}

@Injectable()
export class BalancesService {
  constructor(
    private readonly database: Database,
    private readonly types: LeaveTypesRepository,
    private readonly people: PeopleRepository,
    private readonly scope: ScopeService,
    private readonly clock: Clock,
  ) {}

  async of(caller: Caller, userId: number, query: BalancesQuery): Promise<BalanceView[]> {
    const person = await this.people.find(this.database.db, userId);
    if (!person || !this.scope.canSeePerson(caller, person)) throw notFound();
    const year = query.year ?? yearOf(this.clock.today());
    const used = await this.types.usageByType(this.database.db, userId, year);
    const types = await this.types.list(this.database.db);
    return types.map((type) => {
      const usage = used.get(type.id) ?? { year, yearlyDays: 0, approvedDays: 0, pendingDays: 0 };
      return {
        leave_type: type,
        year,
        yearly_days: usage.yearlyDays,
        approved: usage.approvedDays,
        pending: usage.pendingDays,
        balance: balanceDays(usage),
        available: availableDays(usage),
      };
    });
  }
}

@ApiTags('Balances')
@Controller()
export class BalancesController {
  constructor(private readonly balances: BalancesService) {}

  @Get('me/balances')
  @ApiOperation({ summary: 'My balances for a year' })
  @ApiOkResponse({ type: [BalanceView] })
  @ApiSignedIn(422)
  myBalances(
    @CurrentCaller() caller: Caller,
    @Query() query: BalancesQuery,
  ): Promise<BalanceView[]> {
    return this.balances.of(caller, caller.userId, query);
  }

  @Get('employees/:id/balances')
  @ApiOperation({ summary: "An employee's balances, for their line manager and HR" })
  @ApiOkResponse({ type: [BalanceView] })
  @ApiSignedIn(404, 422)
  employeeBalances(
    @CurrentCaller() caller: Caller,
    @Param('id', IdPipe) id: number,
    @Query() query: BalancesQuery,
  ): Promise<BalanceView[]> {
    return this.balances.of(caller, id, query);
  }
}

@Module({ controllers: [BalancesController], providers: [BalancesService] })
export class BalancesModule {}
