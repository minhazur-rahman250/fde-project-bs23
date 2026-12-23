import { ApiProperty } from '@nestjs/swagger';
import { PageView } from '../common/paging.js';
import { PersonView } from '../common/user.view.js';
import type { CallRow } from '../database/calls.repository.js';
import { listOf } from '../domain/calls.js';
import {
  CALL_KINDS,
  CALL_STATES,
  type CallKind,
  type CallState,
  type PlannedList,
} from '../domain/types.js';

const PLANNED_LISTS: PlannedList[] = ['OVERDUE', 'TODAY', 'UPCOMING'];

export class CallLeadView extends PersonView {
  @ApiProperty({ example: '01711000000' })
  phone!: string;
}

export class CallView {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  lead!: CallLeadView;

  @ApiProperty({ description: "The lead's salesperson while planned, then who finished it" })
  salesperson!: PersonView;

  @ApiProperty({ enum: CALL_KINDS, enumName: 'CallKind' })
  kind!: CallKind;

  @ApiProperty()
  dueAt!: Date;

  @ApiProperty({ example: 'About sizes' })
  note!: string;

  @ApiProperty({ enum: CALL_STATES, enumName: 'CallState' })
  state!: CallState;

  @ApiProperty({
    enum: PLANNED_LISTS,
    enumName: 'PlannedList',
    nullable: true,
    description: 'Where a planned call is now; null for a finished one',
  })
  list!: PlannedList | null;

  @ApiProperty({ type: String, nullable: true, description: 'What happened, or the reason' })
  outcome!: string | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  finishedAt!: Date | null;
}

export class CallPageView extends PageView {
  @ApiProperty({ type: [CallView] })
  items!: CallView[];
}

export class CountsView {
  @ApiProperty({ type: 'integer' })
  OVERDUE!: number;

  @ApiProperty({ type: 'integer' })
  TODAY!: number;

  @ApiProperty({ type: 'integer' })
  UPCOMING!: number;

  @ApiProperty({ type: 'integer' })
  DONE_THIS_WEEK!: number;
}

export class CallListView extends CallPageView {
  @ApiProperty({ description: 'How many calls each list has' })
  counts!: CountsView;
}

export const toCallView = (call: CallRow, now: Date): CallView => ({
  ...call,
  list: call.state === 'PLANNED' ? listOf(call.dueAt, now) : null,
});
