import { Controller, Get, Module } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiProperty, ApiTags } from '@nestjs/swagger';
import { OnlyFor } from '../common/access.js';
import { Clock } from '../common/clock.js';
import { ApiSignedIn } from '../common/openapi.js';
import { PersonView } from '../common/user.view.js';
import { CallsRepository } from '../database/calls.repository.js';

export class NumbersView {
  @ApiProperty()
  salesperson!: PersonView;

  @ApiProperty({ type: 'integer', description: 'Planned calls from before today' })
  overdue!: number;

  @ApiProperty({ type: 'integer', description: 'Calls this person did this week, from Sunday' })
  done!: number;
}

@ApiTags('Numbers')
@Controller('numbers')
export class NumbersController {
  constructor(
    private readonly calls: CallsRepository,
    private readonly clock: Clock,
  ) {}

  @ApiOperation({ summary: 'Overdue calls and calls done this week, for each salesperson' })
  @Get()
  @OnlyFor('MANAGER')
  @ApiOkResponse({ type: [NumbersView] })
  @ApiSignedIn(403)
  teamNumbers(): Promise<NumbersView[]> {
    return this.calls.numbers(this.clock.now());
  }
}

@Module({ controllers: [NumbersController] })
export class NumbersModule {}
