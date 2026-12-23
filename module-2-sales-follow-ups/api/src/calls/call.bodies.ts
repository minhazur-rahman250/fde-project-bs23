import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Check,
  ifSent,
  isId,
  MAX_TEXT,
  oneOf,
  requiredText,
  textLike,
  Trim,
} from '../common/fields.js';
import { PageQuery } from '../common/paging.js';
import { isDate, isTime } from '../domain/dhaka.js';
import { CALL_KINDS, CALL_LISTS, type CallKind, type CallList } from '../domain/types.js';

const TEXT = { maxLength: MAX_TEXT };

export class NewTimeBody {
  @ApiProperty({ example: '2026-12-13', description: 'A date in Dhaka' })
  @Check(textLike(isDate, 'NOT_A_DATE'))
  date!: string;

  @ApiProperty({ example: '11:00', description: 'A time in Dhaka, 00:00 to 23:59' })
  @Check(textLike(isTime, 'NOT_A_TIME'))
  time!: string;
}

export class NewCallBody extends NewTimeBody {
  @ApiProperty({ enum: CALL_KINDS, enumName: 'CallKind' })
  @Check(oneOf(CALL_KINDS))
  kind!: CallKind;

  @ApiProperty({ ...TEXT, example: 'About sizes' })
  @Trim()
  @Check(requiredText(MAX_TEXT))
  note!: string;
}

export class ReasonBody {
  @ApiProperty({ ...TEXT, example: 'School closed' })
  @Trim()
  @Check(requiredText(MAX_TEXT))
  reason!: string;
}

export class MoveCallBody extends NewTimeBody {
  @ApiProperty({ ...TEXT, example: 'The school asked' })
  @Trim()
  @Check(requiredText(MAX_TEXT))
  reason!: string;
}

export class DoneBody {
  @ApiProperty({ ...TEXT, example: 'They want 100 M and 50 L.' })
  @Trim()
  @Check(requiredText(MAX_TEXT))
  whatHappened!: string;
}

export class CallQuery extends PageQuery {
  @ApiPropertyOptional({ enum: CALL_LISTS, enumName: 'CallList', default: 'TODAY' })
  @Check(oneOf(CALL_LISTS))
  list: CallList = 'TODAY';

  @ApiPropertyOptional({ format: 'uuid', description: 'For the manager; ignored for others' })
  @Check(ifSent(textLike(isId, 'NOT_VALID')))
  salespersonId?: string;
}
