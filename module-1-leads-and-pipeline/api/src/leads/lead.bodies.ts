import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Check,
  ifSent,
  MAX_INT,
  NOT_VALID,
  oneOf,
  optionalText,
  requiredText,
  ToNumber,
  Trim,
  wholeNumber,
  type Rule,
} from '../common/fields.js';
import { toStandardPhone } from '../domain/phone.js';
import {
  LOST_REASONS,
  SOURCES,
  STEPS,
  type LostReason,
  type Source,
  type Step,
} from '../domain/types.js';

const MAX_AMOUNT = 999_999_999;
export const CHOOSE_SALESPERSON = 'Choose a salesperson.';

const isPhone: Rule = (value) => {
  if (value === undefined || value === null || value === '') return "Enter the customer's phone.";
  return typeof value === 'string' && toStandardPhone(value)
    ? null
    : 'Enter a Bangladesh mobile number, such as 01711000000.';
};
const isName = requiredText(100, "Enter the customer's name.");
const isSource = oneOf(SOURCES, 'Choose Phone, Facebook or Website.');
const isNote = optionalText(1000);
const isAmount = wholeNumber(1, MAX_AMOUNT, 'Enter whole taka from 1 to 99,99,99,999.');
const isStep = oneOf(STEPS, 'Choose a step from the list.');

const NAME = { example: 'Rina', maxLength: 100 };
const PHONE = {
  example: '01711-000000',
  description: 'Spaces, hyphens, +880 and Bangla digits are accepted',
};
const SOURCE = { enum: SOURCES, enumName: 'Source' };
const NOTE = { type: String, nullable: true, maxLength: 1000, example: 'Wedding stage' };
const AMOUNT = { type: 'integer', minimum: 1, maximum: MAX_AMOUNT, example: 50000 } as const;

export class NewLeadBody {
  @ApiProperty(NAME)
  @Trim()
  @Check(isName)
  name!: string;

  @ApiProperty(PHONE)
  @Trim()
  @Check(isPhone)
  phone!: string;

  @ApiProperty(SOURCE)
  @Check(isSource)
  source!: Source;

  @ApiPropertyOptional(NOTE)
  @Trim()
  @Check(isNote)
  note?: string | null;

  @ApiProperty(AMOUNT)
  @Check(isAmount)
  amount!: number;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    format: 'uuid',
    description: 'Required for the owner. A salesperson may leave it out',
  })
  @Check(() => null)
  salespersonId?: string | null;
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

  @ApiPropertyOptional(SOURCE)
  @Check(ifSent(isSource))
  source?: Source;

  @ApiPropertyOptional({ ...NOTE, description: 'An empty note clears it' })
  @Trim()
  @Check(isNote)
  note?: string | null;

  @ApiPropertyOptional(AMOUNT)
  @Check(ifSent(isAmount))
  amount?: number;

  @ApiProperty({ type: 'integer', minimum: 1, description: 'The version that was opened' })
  @Check(wholeNumber(1, MAX_INT, 'Reload the lead and try again.'))
  version!: number;
}

export class MoveBody {
  @ApiProperty({ enum: STEPS, enumName: 'Step' })
  @Check(isStep)
  step!: Step;

  @ApiPropertyOptional({
    enum: LOST_REASONS,
    enumName: 'LostReason',
    nullable: true,
    description: 'Required for LOST, and refused for any other step',
  })
  @Check((value) =>
    value === undefined || value === null || LOST_REASONS.includes(value as LostReason)
      ? null
      : 'Choose why the lead was lost.',
  )
  lostReason?: LostReason | null;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: 200,
    description: 'Required for the reason OTHER, and refused for any other reason',
  })
  @Trim()
  @Check(optionalText(200))
  lostReasonText?: string | null;
}

export class HandOverBody {
  @ApiProperty({ format: 'uuid' })
  @Check(() => null)
  salespersonId!: string;
}

export class LeadQuery {
  @ApiPropertyOptional({ description: 'Part of a name or phone', example: '01711' })
  @Trim()
  @Check((value) => (value === undefined || typeof value === 'string' ? null : NOT_VALID))
  q?: string;

  @ApiPropertyOptional({ enum: STEPS, enumName: 'Step' })
  @Check(ifSent(isStep))
  step?: Step;

  @ApiPropertyOptional({
    enum: ['true', 'false'],
    description: 'true lists only Waiting leads; false lists every lead',
  })
  @Check(ifSent(oneOf(['true', 'false'], NOT_VALID)))
  waiting?: 'true' | 'false';

  @ApiPropertyOptional({ format: 'uuid', description: 'For the owner; ignored for a salesperson' })
  @Check(() => null)
  salespersonId?: string;

  @ApiPropertyOptional({ type: 'integer', minimum: 1, default: 1 })
  @ToNumber()
  @Check(wholeNumber(1, MAX_INT, NOT_VALID))
  page: number = 1;

  @ApiPropertyOptional({ type: 'integer', minimum: 1, maximum: 100, default: 20 })
  @ToNumber()
  @Check(wholeNumber(1, 100, NOT_VALID))
  pageSize: number = 20;
}
