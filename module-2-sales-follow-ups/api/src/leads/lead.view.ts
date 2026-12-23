import { ApiProperty } from '@nestjs/swagger';
import { PageView } from '../common/paging.js';
import { PersonView } from '../common/user.view.js';
import {
  CALL_KINDS,
  HISTORY_KINDS,
  type CallKind,
  type FieldChange,
  type HistoryKind,
} from '../domain/types.js';

export class LeadView {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Green Field School' })
  name!: string;

  @ApiProperty({ example: '01711000000' })
  phone!: string;

  @ApiProperty({ example: '150 shirts for the sports day' })
  note!: string;

  @ApiProperty()
  salesperson!: PersonView;

  @ApiProperty({ type: 'integer', description: 'Send it back with an edit' })
  version!: number;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  nextCallAt!: Date | null;
}

export class LeadPageView extends PageView {
  @ApiProperty({ type: [LeadView] })
  items!: LeadView[];
}

export class FieldChangeView implements FieldChange {
  @ApiProperty({ example: 'phone' })
  field!: string;

  @ApiProperty()
  from!: string;

  @ApiProperty()
  to!: string;
}

export class HistoryEntryView {
  @ApiProperty({ type: 'integer' })
  id!: number;

  @ApiProperty({ enum: HISTORY_KINDS, enumName: 'HistoryKind' })
  kind!: HistoryKind;

  @ApiProperty()
  happenedAt!: Date;

  @ApiProperty({ description: 'Who did it' })
  actor!: PersonView;

  @ApiProperty({ enum: CALL_KINDS, enumName: 'CallKind', nullable: true })
  callKind!: CallKind | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  dueAt!: Date | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    description: 'The date before a move',
  })
  oldDueAt!: Date | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'The note, what happened, or the reason',
  })
  words!: string | null;

  @ApiProperty({ type: [FieldChangeView], nullable: true, description: 'With LEAD_EDITED' })
  changes!: FieldChangeView[] | null;

  @ApiProperty({ type: PersonView, nullable: true, description: 'With HANDED_OVER' })
  from!: PersonView | null;

  @ApiProperty({ type: PersonView, nullable: true, description: 'With HANDED_OVER' })
  to!: PersonView | null;
}

export class HistoryPageView extends PageView {
  @ApiProperty({ type: [HistoryEntryView] })
  items!: HistoryEntryView[];
}
