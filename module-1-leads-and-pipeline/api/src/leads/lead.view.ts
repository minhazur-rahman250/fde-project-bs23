import { ApiProperty } from '@nestjs/swagger';
import type { LeadRow } from '../database/leads.repository.js';
import { allowedSteps } from '../domain/steps.js';
import {
  LOST_REASONS,
  SOURCES,
  STEPS,
  type LostReason,
  type Source,
  type Step,
} from '../domain/types.js';
import { isWaiting } from '../domain/waiting.js';
import { PersonView } from '../users/user.view.js';

export class LeadView {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Rina' })
  name!: string;

  @ApiProperty({ example: '01711000000' })
  phone!: string;

  @ApiProperty({ enum: SOURCES, enumName: 'Source' })
  source!: Source;

  @ApiProperty({ type: String, nullable: true })
  note!: string | null;

  @ApiProperty({ type: 'integer', example: 50000 })
  amount!: number;

  @ApiProperty({ enum: STEPS, enumName: 'Step' })
  step!: Step;

  @ApiProperty({ enum: LOST_REASONS, enumName: 'LostReason', nullable: true })
  lostReason!: LostReason | null;

  @ApiProperty({ type: String, nullable: true })
  lostReasonText!: string | null;

  @ApiProperty()
  salesperson!: PersonView;

  @ApiProperty({ type: 'integer', description: 'Send it back with an edit' })
  version!: number;

  @ApiProperty()
  cameInAt!: Date;

  @ApiProperty()
  lastTouchedAt!: Date;

  @ApiProperty({ description: 'Open, and last touched 7 or more Dhaka days ago' })
  waiting!: boolean;

  @ApiProperty({ enum: STEPS, enumName: 'Step', isArray: true })
  allowedSteps!: Step[];
}

export class LeadPageView {
  @ApiProperty({ type: [LeadView] })
  items!: LeadView[];

  @ApiProperty({ type: 'integer', example: 1 })
  page!: number;

  @ApiProperty({ type: 'integer', example: 20 })
  pageSize!: number;

  @ApiProperty({ type: 'integer', description: 'All matching leads, on every page' })
  total!: number;
}

export const toLeadView = (lead: LeadRow, now: Date): LeadView => ({
  ...lead,
  waiting: isWaiting(lead.step, lead.lastTouchedAt, now),
  allowedSteps: [...allowedSteps(lead.step)],
});
