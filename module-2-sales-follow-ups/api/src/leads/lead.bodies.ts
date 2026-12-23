import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Check,
  ifSent,
  isId,
  MAX_INT,
  MAX_NAME,
  MAX_TEXT,
  requiredText,
  textLike,
  Trim,
  wholeNumber,
} from '../common/fields.js';
import { PageQuery } from '../common/paging.js';
import { toStandardPhone } from '../domain/phone.js';

const isPhone = textLike((text) => toStandardPhone(text) !== null, 'NOT_A_PHONE');
const isName = requiredText(MAX_NAME);
const isNote = requiredText(MAX_TEXT);

const NAME = { example: 'Green Field School', maxLength: MAX_NAME };
const PHONE = {
  example: '01711-000000',
  description: 'Mobile or landline; spaces, hyphens, +880 and Bangla digits are accepted',
};
const NOTE = { example: '150 shirts for the sports day', maxLength: MAX_TEXT };

export class NewLeadBody {
  @ApiProperty(NAME)
  @Trim()
  @Check(isName)
  name!: string;

  @ApiProperty(PHONE)
  @Trim()
  @Check(isPhone)
  phone!: string;

  @ApiProperty(NOTE)
  @Trim()
  @Check(isNote)
  note!: string;

  @ApiPropertyOptional({ format: 'uuid', description: 'The manager must choose; others may not' })
  @Check(() => null)
  salespersonId?: string;
}

export class EditLeadBody {
  @ApiPropertyOptional(NAME)
  @Trim()
  @Check(ifSent(isName))
  name?: string;

  @ApiPropertyOptional(PHONE)
  @Trim()
  @Check(ifSent(isPhone))
  phone?: string;

  @ApiPropertyOptional(NOTE)
  @Trim()
  @Check(ifSent(isNote))
  note?: string;

  @ApiProperty({ type: 'integer', minimum: 1, description: 'The version that was opened' })
  @Check(wholeNumber(1, MAX_INT))
  version!: number;
}

export class HandOverBody {
  @ApiProperty({ format: 'uuid' })
  @Check(textLike(isId, 'CHOOSE_SALESPERSON'))
  salespersonId!: string;
}

export class LeadQuery extends PageQuery {
  @ApiPropertyOptional({ description: 'Part of a name or phone', example: '01711' })
  @Trim()
  @Check((value) => (value === undefined || typeof value === 'string' ? null : 'NOT_VALID'))
  q?: string;

  @ApiPropertyOptional({ format: 'uuid', description: 'For the manager; ignored for others' })
  @Check(ifSent(textLike(isId, 'NOT_VALID')))
  salespersonId?: string;
}
