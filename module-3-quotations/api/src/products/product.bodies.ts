import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Check,
  ifSent,
  isAmount,
  MAX_INT,
  MAX_NAME,
  oneOf,
  optionalText,
  requiredText,
  Tidy,
  wholeNumber,
} from '../common/fields.js';
import { PageQuery } from '../common/paging.js';

const MAX_PRICE = 1_00_00_000;
const isPrice = isAmount(MAX_PRICE);
const isName = requiredText(MAX_NAME);

const NAME = { example: 'Sofa', maxLength: MAX_NAME };
const PRICE = {
  type: 'integer',
  minimum: 1,
  maximum: MAX_PRICE,
  example: 60_000,
  description: 'Whole taka',
} as const;

export class NewProductBody {
  @ApiProperty(NAME)
  @Tidy()
  @Check(isName)
  name!: string;

  @ApiProperty(PRICE)
  @Check(isPrice)
  price!: number;
}

export class ChangeProductBody {
  @ApiPropertyOptional(NAME)
  @Tidy()
  @Check(ifSent(isName))
  name?: string;

  @ApiPropertyOptional(PRICE)
  @Check(ifSent(isPrice))
  price?: number;

  @ApiPropertyOptional({ description: 'Whether it can be chosen for a quotation' })
  @Check(ifSent(oneOf([true, false])))
  listed?: boolean;

  @ApiProperty({ type: 'integer', minimum: 1, description: 'The version that was opened' })
  @Check(wholeNumber(1, MAX_INT))
  version!: number;
}

export class ProductQuery extends PageQuery {
  @ApiPropertyOptional({ description: 'Part of a name', example: 'sofa' })
  @Tidy()
  @Check(optionalText)
  q?: string;

  @ApiPropertyOptional({
    enum: ['true', 'false'],
    default: 'false',
    description: 'Leave out products that are off the list',
  })
  @Check(oneOf(['true', 'false']))
  onlyListed: string = 'false';
}
