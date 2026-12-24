import { ApiProperty } from '@nestjs/swagger';
import { PageView } from '../common/paging.js';
import { PersonView } from '../common/user.view.js';
import type { ProductRow } from '../database/products.repository.js';

export class ProductView {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Sofa' })
  name!: string;

  @ApiProperty({ type: 'integer', example: 60_000, description: 'Whole taka' })
  price!: number;

  @ApiProperty({ description: 'Whether it can be chosen for a quotation' })
  listed!: boolean;

  @ApiProperty({ type: 'integer', description: 'Send it back with a change' })
  version!: number;
}

export class ProductPageView extends PageView {
  @ApiProperty({ type: [ProductView] })
  items!: ProductView[];
}

export class ProductChangeView {
  @ApiProperty({ type: 'integer' })
  id!: number;

  @ApiProperty({ description: 'Who did it' })
  actor!: PersonView;

  @ApiProperty()
  happenedAt!: Date;

  @ApiProperty({ example: 'Sofa', description: 'The name after the change' })
  name!: string;

  @ApiProperty({ type: 'integer', example: 60_000, description: 'The price after the change' })
  price!: number;

  @ApiProperty({ description: 'Whether it was on the list after the change' })
  listed!: boolean;
}

export class ProductHistoryView extends PageView {
  @ApiProperty({ type: [ProductChangeView] })
  items!: ProductChangeView[];
}

export const toProductView = ({ id, name, price, listed, version }: ProductRow): ProductView => ({
  id,
  name,
  price,
  listed,
  version,
});
