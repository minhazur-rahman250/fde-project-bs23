import { ApiProperty } from '@nestjs/swagger';
import { PageView } from '../common/paging.js';
import { PersonView } from '../common/user.view.js';
import {
  HISTORY_KINDS,
  STAGES,
  type FieldChange,
  type HistoryKind,
  type QuotationStatus,
  type Stage,
} from '../domain/types.js';
import { QuotationView, STATUS } from '../quotations/quotation.view.js';

export class DealView {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Mr Hasan' })
  customer!: string;

  @ApiProperty({ example: '01711000000' })
  phone!: string;

  @ApiProperty({ example: 'A sofa set for the living room' })
  note!: string;

  @ApiProperty({ type: 'integer', example: 80_000, description: 'Whole taka' })
  expectedAmount!: number;

  @ApiProperty()
  salesperson!: PersonView;

  @ApiProperty({ enum: STAGES, enumName: 'Stage' })
  stage!: Stage;

  @ApiProperty({ type: String, nullable: true })
  lostReason!: string | null;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    description: 'The total of the accepted quotation',
  })
  wonAmount!: number | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  closedAt!: Date | null;

  @ApiProperty({ type: 'integer', description: 'Send it back with a correction' })
  version!: number;

  @ApiProperty()
  createdAt!: Date;
}

export class LatestQuotationView {
  @ApiProperty({ type: 'integer', example: 2 })
  number!: number;

  @ApiProperty(STATUS)
  status!: QuotationStatus;

  @ApiProperty({ type: 'integer', example: 63_000 })
  total!: number;
}

export class ListedDealView extends DealView {
  @ApiProperty({ type: LatestQuotationView, nullable: true, description: 'The latest version' })
  latest!: LatestQuotationView | null;
}

export class StageCountsView implements Record<Stage, number> {
  @ApiProperty({ type: 'integer' })
  NEW!: number;

  @ApiProperty({ type: 'integer' })
  QUOTED!: number;

  @ApiProperty({ type: 'integer' })
  WON!: number;

  @ApiProperty({ type: 'integer' })
  LOST!: number;
}

export class DealPageView extends PageView {
  @ApiProperty({ type: [ListedDealView] })
  items!: ListedDealView[];

  @ApiProperty({ description: 'How many deals of each stage the same search finds' })
  counts!: StageCountsView;
}

export class OpenDealView extends DealView {
  @ApiProperty({ type: [QuotationView], description: 'Every version, the latest first' })
  quotations!: QuotationView[];
}

export class FieldChangeView implements FieldChange {
  @ApiProperty({ example: 'note', description: 'A field of the deal, or the name of a product' })
  field!: string;

  @ApiProperty({ description: 'The earlier value, or the earlier quantity' })
  from!: string;

  @ApiProperty()
  to!: string;
}

export class HistoryQuotationView {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ type: 'integer', example: 1 })
  number!: number;
}

export class HistoryEntryView {
  @ApiProperty({ enum: HISTORY_KINDS, enumName: 'HistoryKind' })
  kind!: HistoryKind;

  @ApiProperty()
  happenedAt!: Date;

  @ApiProperty({ type: PersonView, nullable: true, description: 'Nobody, when time did it' })
  actor!: PersonView | null;

  @ApiProperty({ type: HistoryQuotationView, nullable: true })
  quotation!: HistoryQuotationView | null;

  @ApiProperty({ type: 'integer', nullable: true, description: 'The total or amount, whole taka' })
  amount!: number | null;

  @ApiProperty({ type: String, nullable: true, description: 'A reason or a comment' })
  words!: string | null;

  @ApiProperty({ type: [FieldChangeView], nullable: true })
  changes!: FieldChangeView[] | null;
}

export class HistoryPageView extends PageView {
  @ApiProperty({ type: [HistoryEntryView] })
  items!: HistoryEntryView[];
}
