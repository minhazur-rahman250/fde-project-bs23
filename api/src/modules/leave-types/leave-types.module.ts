import { Body, Controller, Get, Injectable, Module, Param, Post, Put, Query } from '@nestjs/common';
import {
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiProperty,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { Database } from '../../database/database.js';
import { LeaveTypesRepository } from '../../database/repositories/leave-types.repository.js';
import { TransactionRunner } from '../../database/transaction-runner.js';
import { employeesAbove, employeesAboveMessage } from '../../domain/balance.js';
import { yearOf } from '../../domain/dates.js';
import { Clock } from '../../platform/clock.js';
import { conflict, conflictOn, notFound } from '../../platform/errors.js';
import { ApiSignedIn } from '../../platform/openapi.js';
import {
  Check,
  check,
  IdPipe,
  text,
  ToNumber,
  Trim,
  wholeNumber,
} from '../../platform/validation.js';
import { Roles } from '../auth/caller.js';

const yearlyDays = wholeNumber(0, 366, 'Enter a whole number of days from 0 to 366.');

export class YearlyDaysDto {
  @ApiProperty({ type: 'integer', example: 12, minimum: 0, maximum: 366 })
  @Check(yearlyDays)
  yearly_days!: number;
}

export class CreateLeaveTypeDto extends YearlyDaysDto {
  @ApiProperty({ example: 'Maternity', maxLength: 50 })
  @Trim()
  @Check(text(50, 'Enter a name.'))
  name!: string;
}

/** The year is checked in the service, because the years allowed depend on today. */
class LeaveTypesQuery {
  @ToNumber()
  @Check(() => null)
  year?: unknown;
}

export class LeaveTypeView {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 'Casual' })
  name!: string;

  @ApiProperty({ example: 2026 })
  year!: number;

  @ApiProperty({ example: 10 })
  yearly_days!: number;
}

@Injectable()
export class LeaveTypesService {
  constructor(
    private readonly database: Database,
    private readonly types: LeaveTypesRepository,
    private readonly transactions: TransactionRunner,
    private readonly clock: Clock,
  ) {}

  async list(query: unknown): Promise<LeaveTypeView[]> {
    const thisYear = yearOf(this.clock.today());
    const { year: asked } = await check(LeaveTypesQuery, query, ({ year }) =>
      year === undefined || year === thisYear || year === thisYear + 1
        ? []
        : [{ field: 'year', message: `Choose ${thisYear} or ${thisYear + 1}.` }],
    );
    const year = asked === thisYear + 1 ? thisYear + 1 : thisYear;
    const days = await this.types.yearlyDays(this.database.db, year);
    const types = await this.types.list(this.database.db);
    return types.map((type) => ({ ...type, year, yearly_days: days.get(type.id) ?? 0 }));
  }

  /** The yearly days given count from the current year (HR-2). */
  create(dto: CreateLeaveTypeDto): Promise<LeaveTypeView> {
    const year = yearOf(this.clock.today());
    const now = this.clock.now();
    const taken = { leave_types_name_unique: 'A leave type with this name already exists.' };
    return conflictOn(taken, () =>
      this.transactions.run(async (tx) => {
        const id = await this.types.insert(tx, dto.name, now);
        await this.types.setYearlyDays(tx, { typeId: id, year }, dto.yearly_days, now);
        return { id, name: dto.name, year, yearly_days: dto.yearly_days };
      }),
    );
  }

  async setYearlyDays(typeId: number, yearText: string, body: unknown): Promise<LeaveTypeView> {
    const thisYear = yearOf(this.clock.today());
    const year = Number(yearText);
    const { yearly_days: days } = await check(YearlyDaysDto, body, () =>
      year === thisYear || year === thisYear + 1
        ? []
        : [
            {
              field: 'year',
              message: `Yearly days can be set for ${thisYear} or ${thisYear + 1} only.`,
            },
          ],
    );
    const now = this.clock.now();
    return this.transactions.run(async (tx) => {
      const type = await this.types.find(tx, typeId);
      if (!type) throw notFound();
      const key = { typeId, year };
      // The lock keeps new requests of this type and year waiting until the change is saved.
      await this.types.lockEntitlement(tx, key, now, 'update');
      const above = employeesAbove(days, await this.types.usedByEveryone(tx, key));
      if (above.length > 0) throw conflict(employeesAboveMessage(above));
      await this.types.setYearlyDays(tx, key, days, now);
      return { ...type, year, yearly_days: days };
    });
  }
}

@ApiTags('Leave types')
@Controller('leave-types')
export class LeaveTypesController {
  constructor(private readonly types: LeaveTypesService) {}

  @Get()
  @ApiOperation({ summary: 'Leave types with the yearly days of this year or the next' })
  @ApiQuery({
    name: 'year',
    type: 'integer',
    required: false,
    example: 2027,
    description: 'This year if left out; next year is the only other choice',
  })
  @ApiOkResponse({ type: [LeaveTypeView] })
  @ApiSignedIn(422)
  listLeaveTypes(@Query() query: unknown): Promise<LeaveTypeView[]> {
    return this.types.list(query);
  }

  @Post()
  @Roles('hr_officer')
  @ApiOperation({ summary: 'Add a leave type' })
  @ApiCreatedResponse({ type: LeaveTypeView })
  @ApiSignedIn(403, 409, 422)
  createLeaveType(@Body() dto: CreateLeaveTypeDto): Promise<LeaveTypeView> {
    return this.types.create(dto);
  }

  @Put(':id/entitlements/:year')
  @Roles('hr_officer')
  @ApiOperation({ summary: 'Set the yearly days of a leave type for this year or the next' })
  @ApiParam({ name: 'year', type: 'integer', example: 2027 })
  @ApiBody({ type: YearlyDaysDto })
  @ApiOkResponse({ type: LeaveTypeView })
  @ApiSignedIn(403, 404, 409, 422)
  setYearlyDays(
    @Param('id', IdPipe) id: number,
    @Param('year') year: string,
    @Body() body: unknown,
  ): Promise<LeaveTypeView> {
    return this.types.setYearlyDays(id, year, body);
  }
}

@Module({ controllers: [LeaveTypesController], providers: [LeaveTypesService] })
export class LeaveTypesModule {}
