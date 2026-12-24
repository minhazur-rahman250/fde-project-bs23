import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Check,
  ifSent,
  isAmount,
  MAX_INT,
  MAX_NAME,
  MAX_TEXT,
  oneOf,
  optionalText,
  requiredText,
  textLike,
  Tidy,
  wholeNumber,
} from '../common/fields.js';
import { PageQuery } from '../common/paging.js';
import { isMonth } from '../domain/dhaka.js';
import { toStandardPhone } from '../domain/phone.js';
import { STAGES, type Stage } from '../domain/types.js';

const MAX_EXPECTED = 1_00_00_00_000;
const isCustomer = requiredText(MAX_NAME);
const isPhone = textLike((text) => toStandardPhone(text) !== null, 'NOT_A_PHONE');
const isNote = requiredText(MAX_TEXT);
const isExpected = isAmount(MAX_EXPECTED);

const CUSTOMER = { example: 'Mr Hasan', maxLength: MAX_NAME };
const PHONE = {
  example: '01711-000000',
  description: 'Mobile or landline; spaces, hyphens, +880 and Bangla digits are accepted',
};
const NOTE = { example: 'A sofa set for the living room', maxLength: MAX_TEXT };
const EXPECTED = {
  type: 'integer',
  minimum: 1,
  maximum: MAX_EXPECTED,
  example: 80_000,
  description: 'Whole taka',
} as const;

export class NewDealBody {
  @ApiProperty(CUSTOMER)
  @Tidy()
  @Check(isCustomer)
  customer!: string;

  @ApiProperty(PHONE)
  @Tidy()
  @Check(isPhone)
  phone!: string;

  @ApiProperty(NOTE)
  @Tidy()
  @Check(isNote)
  note!: string;

  @ApiProperty(EXPECTED)
  @Check(isExpected)
  expectedAmount!: number;
}

export class EditDealBody {
  @ApiPropertyOptional(CUSTOMER)
  @Tidy()
  @Check(ifSent(isCustomer))
  customer?: string;

  @ApiPropertyOptional(PHONE)
  @Tidy()
  @Check(ifSent(isPhone))
  phone?: string;

  @ApiPropertyOptional(NOTE)
  @Tidy()
  @Check(ifSent(isNote))
  note?: string;

  @ApiPropertyOptional(EXPECTED)
  @Check(ifSent(isExpected))
  expectedAmount?: number;

  @ApiProperty({ type: 'integer', minimum: 1, description: 'The version that was opened' })
  @Check(wholeNumber(1, MAX_INT))
  version!: number;
}

export class LostBody {
  @ApiProperty({ example: 'Bought elsewhere', maxLength: MAX_TEXT })
  @Tidy()
  @Check(requiredText(MAX_TEXT))
  reason!: string;
}

export class DealQuery extends PageQuery {
  @ApiPropertyOptional({ description: "Part of the customer's name or phone", example: 'hasan' })
  @Tidy()
  @Check(optionalText)
  q?: string;

  @ApiPropertyOptional({ enum: STAGES, enumName: 'Stage' })
  @Check(ifSent(oneOf(STAGES)))
  stage?: Stage;

  @ApiPropertyOptional({ example: '2026-12', description: 'Only deals won in this Dhaka month' })
  @Check(ifSent(textLike(isMonth, 'NOT_A_MONTH')))
  wonIn?: string;
}
