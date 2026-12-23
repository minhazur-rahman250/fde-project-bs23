import { Controller, Get, Module } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiProperty, ApiTags } from '@nestjs/swagger';
import { CurrentCaller } from '../common/access.js';
import { ApiSignedIn } from '../common/openapi.js';
import { LeadsRepository } from '../database/leads.repository.js';
import { stepNumbers } from '../domain/step-numbers.js';
import { STEPS, type Caller, type Step } from '../domain/types.js';

export class StepTotalView {
  @ApiProperty({ enum: STEPS, enumName: 'Step' })
  step!: Step;

  @ApiProperty({ type: 'integer', example: 3 })
  count!: number;

  @ApiProperty({ type: 'integer', example: 140000, description: 'Whole taka' })
  total!: number;
}

@ApiTags('Pipeline')
@Controller('pipeline')
export class PipelineController {
  constructor(private readonly leads: LeadsRepository) {}

  @ApiOperation({ summary: 'Number of leads and total amount at each of the four steps' })
  @Get()
  @ApiOkResponse({ type: [StepTotalView] })
  @ApiSignedIn()
  async stepTotals(@CurrentCaller() caller: Caller): Promise<StepTotalView[]> {
    return stepNumbers(await this.leads.totalsByStep(caller));
  }
}

@Module({ controllers: [PipelineController] })
export class PipelineModule {}
