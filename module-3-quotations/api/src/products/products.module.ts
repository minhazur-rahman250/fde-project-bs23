import {
  Body,
  Controller,
  Get,
  Injectable,
  Module,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import {
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentCaller, OnlyFor, requestOf } from '../common/access.js';
import { Refusal } from '../common/errors.js';
import { checkFields, isId } from '../common/fields.js';
import { ApiSignedIn, ID } from '../common/openapi.js';
import { PageQuery } from '../common/paging.js';
import { ProductsRepository } from '../database/products.repository.js';
import type { Caller } from '../domain/types.js';
import { ChangeProductBody, NewProductBody, ProductQuery } from './product.bodies.js';
import { ProductHistoryView, ProductPageView, ProductView } from './product.view.js';
import { ProductsService } from './products.service.js';

/** Answers 404 for a missing or malformed product before any field is checked. */
@Injectable()
export class ProductGuard implements CanActivate {
  constructor(private readonly products: ProductsRepository) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const { id } = requestOf(context).params;
    if (!isId(id) || !(await this.products.exists(id))) throw new Refusal('NOT_FOUND');
    return true;
  }
}

@ApiTags('Price list')
@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @ApiOperation({ summary: 'The price list by name; products that are off the list come last' })
  @Get()
  @ApiQuery({ type: ProductQuery })
  @ApiOkResponse({ type: ProductPageView })
  @ApiSignedIn(422)
  async listProducts(@Query() query: unknown): Promise<ProductPageView> {
    return this.products.list(await checkFields(ProductQuery, query));
  }

  @ApiOperation({ summary: 'Add a product' })
  @Post()
  @OnlyFor('DIRECTOR')
  @ApiBody({ type: NewProductBody })
  @ApiCreatedResponse({ type: ProductView })
  @ApiSignedIn(403, 409, 422)
  async addProduct(@CurrentCaller() caller: Caller, @Body() body: unknown): Promise<ProductView> {
    return this.products.add(caller, await checkFields(NewProductBody, body));
  }

  @ApiOperation({ summary: 'Change a name or price, take a product off the list or put it back' })
  @Patch(':id')
  @OnlyFor('DIRECTOR')
  @UseGuards(ProductGuard)
  @ApiParam(ID)
  @ApiBody({ type: ChangeProductBody })
  @ApiOkResponse({ type: ProductView })
  @ApiSignedIn(403, 404, 409, 422)
  async changeProduct(
    @CurrentCaller() caller: Caller,
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<ProductView> {
    return this.products.change(caller, id, await checkFields(ChangeProductBody, body));
  }

  @ApiOperation({ summary: 'How a product was after each change, the latest first' })
  @Get(':id/history')
  @OnlyFor('DIRECTOR')
  @UseGuards(ProductGuard)
  @ApiParam(ID)
  @ApiQuery({ type: PageQuery })
  @ApiOkResponse({ type: ProductHistoryView })
  @ApiSignedIn(403, 404, 422)
  async productHistory(
    @Param('id') id: string,
    @Query() query: unknown,
  ): Promise<ProductHistoryView> {
    return this.products.historyOf(id, await checkFields(PageQuery, query));
  }
}

@Module({ controllers: [ProductsController], providers: [ProductsService] })
export class ProductsModule {}
