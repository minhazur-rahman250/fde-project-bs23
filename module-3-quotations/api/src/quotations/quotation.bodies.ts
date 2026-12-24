import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { fieldError, type FieldError } from '../common/errors.js';
import {
  Check,
  ifSent,
  isId,
  MAX_INT,
  MAX_TEXT,
  requiredText,
  textLike,
  Tidy,
  wholeNumber,
  type Rule,
} from '../common/fields.js';

const MAX_LINES = 50;
const MAX_QUANTITY = 9999;
const isQuantity = wholeNumber(1, MAX_QUANTITY, 'NOT_A_QUANTITY');

export class LineBody {
  @ApiProperty({ format: 'uuid' })
  productId!: string;

  @ApiProperty({ type: 'integer', minimum: 1, maximum: MAX_QUANTITY, example: 1 })
  quantity!: number;
}

const LINES = {
  type: LineBody,
  isArray: true,
  minItems: 1,
  maxItems: MAX_LINES,
  description: 'Each product once',
} as const;

const areLines: Rule = (value) => {
  if (value === undefined || value === null) return 'REQUIRED';
  if (!Array.isArray(value)) return 'NOT_VALID';
  if (value.length === 0) return 'REQUIRED';
  return value.length > MAX_LINES ? 'TOO_MANY' : null;
};

const VERSION = {
  type: 'integer',
  minimum: 1,
  description: 'The version that was opened',
} as const;
const isVersion = wholeNumber(1, MAX_INT);

export class NewQuotationBody {
  @ApiPropertyOptional(LINES)
  @Check(ifSent(areLines))
  lines?: LineBody[];

  @ApiPropertyOptional({
    format: 'uuid',
    description: 'Instead of lines: take the products and quantities of this earlier version',
  })
  @Check(ifSent(textLike(isId, 'NOT_VALID')))
  fromQuotationId?: string;
}

export class ChangeLinesBody {
  @ApiProperty(LINES)
  @Check(areLines)
  lines!: LineBody[];

  @ApiProperty(VERSION)
  @Check(isVersion)
  version!: number;
}

export class SeenBody {
  @ApiProperty(VERSION)
  @Check(isVersion)
  version!: number;
}

export class SendBackBody extends SeenBody {
  @ApiProperty({ example: 'Too low for this customer', maxLength: MAX_TEXT })
  @Tidy()
  @Check(requiredText(MAX_TEXT))
  comment!: string;
}

/** What is wrong with the lines themselves, naming each, such as lines.0.quantity. */
export function lineErrors({ lines }: { lines?: unknown }): FieldError[] {
  if (areLines(lines) !== null) return [];
  const seen = new Set<unknown>();
  return (lines as unknown[]).flatMap((line, index) => {
    const { productId, quantity } = (line ?? {}) as Partial<LineBody>;
    const errors: FieldError[] = [];
    if (!isId(productId)) errors.push(fieldError(`lines.${index}.productId`, 'NOT_ON_LIST'));
    else if (seen.has(productId)) {
      errors.push(fieldError(`lines.${index}.productId`, 'REPEATED'));
    }
    seen.add(productId);
    const problem = isQuantity(quantity);
    if (problem) errors.push(fieldError(`lines.${index}.quantity`, problem));
    return errors;
  });
}

/** A new quotation comes either from lines or from an earlier version. */
export function sourceErrors(body: NewQuotationBody): FieldError[] {
  if (body.lines !== undefined && body.fromQuotationId !== undefined) {
    return [fieldError('fromQuotationId', 'NOT_VALID')];
  }
  if (body.lines === undefined && body.fromQuotationId === undefined) {
    return [fieldError('lines', 'REQUIRED')];
  }
  return lineErrors(body);
}
