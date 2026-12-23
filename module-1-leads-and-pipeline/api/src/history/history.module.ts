import { Controller, Get, Module, Param, UseGuards } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiParam, ApiProperty, ApiTags } from '@nestjs/swagger';
import { ApiSignedIn } from '../common/openapi.js';
import { HistoryRepository } from '../database/history.repository.js';
import { LOST_REASONS, STEPS, type LostReason, type Step } from '../domain/types.js';
import { LeadGuard } from '../leads/lead.guard.js';
import { PersonView } from '../users/user.view.js';

const KINDS = ['STEP', 'HAND_OVER'] as const;

export class HistoryEntryView {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: KINDS })
  kind!: (typeof KINDS)[number];

  @ApiProperty()
  happenedAt!: Date;

  @ApiProperty({ description: 'Who did it' })
  actor!: PersonView;

  @ApiProperty({ enum: STEPS, enumName: 'Step', nullable: true })
  fromStep!: Step | null;

  @ApiProperty({ enum: STEPS, enumName: 'Step', nullable: true })
  toStep!: Step | null;

  @ApiProperty({ enum: LOST_REASONS, enumName: 'LostReason', nullable: true })
  lostReason!: LostReason | null;

  @ApiProperty({ type: String, nullable: true })
  lostReasonText!: string | null;

  @ApiProperty({ type: PersonView, nullable: true })
  fromSalesperson!: PersonView | null;

  @ApiProperty({ type: PersonView, nullable: true })
  toSalesperson!: PersonView | null;
}

@ApiTags('History')
@Controller('leads/:id/history')
export class HistoryController {
  constructor(private readonly history: HistoryRepository) {}

  @ApiOperation({ summary: 'Step changes and hand-overs of a lead, oldest first' })
  @Get()
  @UseGuards(LeadGuard)
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: [HistoryEntryView] })
  @ApiSignedIn(404)
  leadHistory(@Param('id') id: string): Promise<HistoryEntryView[]> {
    return this.history.listByLead(id);
  }
}

@Module({ controllers: [HistoryController] })
export class HistoryModule {}
