import { ApiProperty } from '@nestjs/swagger';
import { OpenDealView } from '../deals/deal.view.js';

export class EarlierPriceView {
  @ApiProperty({ format: 'uuid' })
  productId!: string;

  @ApiProperty({ type: 'integer', example: 60_000, description: 'In the earlier version' })
  price!: number;
}

export class MadeView {
  @ApiProperty({ description: 'The new version is the first of its quotations' })
  deal!: OpenDealView;

  @ApiProperty({
    type: [String],
    description: 'Products of the earlier version that are off the list',
  })
  leftOut!: string[];

  @ApiProperty({ type: [EarlierPriceView] })
  earlierPrices!: EarlierPriceView[];
}
