import {
  Body,
  Controller,
  Get,
  HttpCode,
  Module,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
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
import { CurrentCaller, OnlyFor } from '../common/access.js';
import { checkFields } from '../common/fields.js';
import { ApiSignedIn, ID } from '../common/openapi.js';
import { PageQuery } from '../common/paging.js';
import type { Caller } from '../domain/types.js';
import { DealQuery, EditDealBody, LostBody, NewDealBody } from './deal.bodies.js';
import { DealGuard } from './deal.guard.js';
import { DealPageView, HistoryPageView, OpenDealView } from './deal.view.js';
import { DealsService } from './deals.service.js';

@ApiTags('Deals')
@Controller('deals')
export class DealsController {
  constructor(private readonly deals: DealsService) {}

  @ApiOperation({ summary: 'Find deals by stage, customer or month won; newest first' })
  @Get()
  @ApiQuery({ type: DealQuery })
  @ApiOkResponse({ type: DealPageView })
  @ApiSignedIn(422)
  async listDeals(@CurrentCaller() caller: Caller, @Query() query: unknown): Promise<DealPageView> {
    return this.deals.search(caller, await checkFields(DealQuery, query));
  }

  @ApiOperation({ summary: 'Save a new deal' })
  @Post()
  @OnlyFor('SALESPERSON')
  @ApiBody({ type: NewDealBody })
  @ApiCreatedResponse({ type: OpenDealView })
  @ApiSignedIn(403, 422)
  async saveDeal(@CurrentCaller() caller: Caller, @Body() body: unknown): Promise<OpenDealView> {
    return this.deals.create(caller, await checkFields(NewDealBody, body));
  }

  @ApiOperation({ summary: 'Open one deal, with every version of its quotations' })
  @Get(':id')
  @UseGuards(DealGuard)
  @ApiParam(ID)
  @ApiOkResponse({ type: OpenDealView })
  @ApiSignedIn(404)
  openDeal(@CurrentCaller() caller: Caller, @Param('id') id: string): Promise<OpenDealView> {
    return this.deals.open(caller, id);
  }

  @ApiOperation({ summary: 'Correct a deal; fields that are not sent keep their value' })
  @Patch(':id')
  @OnlyFor('SALESPERSON')
  @UseGuards(DealGuard)
  @ApiParam(ID)
  @ApiBody({ type: EditDealBody })
  @ApiOkResponse({ type: OpenDealView })
  @ApiSignedIn(403, 404, 409, 422)
  async editDeal(
    @CurrentCaller() caller: Caller,
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<OpenDealView> {
    return this.deals.edit(caller, id, await checkFields(EditDealBody, body));
  }

  @ApiOperation({ summary: 'Mark a deal Lost, with the reason; its open quotations are cancelled' })
  @Post(':id/lost')
  @HttpCode(200)
  @OnlyFor('SALESPERSON')
  @UseGuards(DealGuard)
  @ApiParam(ID)
  @ApiBody({ type: LostBody })
  @ApiOkResponse({ type: OpenDealView })
  @ApiSignedIn(403, 404, 409, 422)
  async loseDeal(
    @CurrentCaller() caller: Caller,
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<OpenDealView> {
    return this.deals.lose(caller, id, (await checkFields(LostBody, body)).reason);
  }

  @ApiOperation({ summary: 'Everything that happened to a deal and its quotations, oldest first' })
  @Get(':id/history')
  @UseGuards(DealGuard)
  @ApiParam(ID)
  @ApiQuery({ type: PageQuery })
  @ApiOkResponse({ type: HistoryPageView })
  @ApiSignedIn(404, 422)
  async dealHistory(@Param('id') id: string, @Query() query: unknown): Promise<HistoryPageView> {
    return this.deals.historyOf(id, await checkFields(PageQuery, query));
  }
}

@Module({ controllers: [DealsController], providers: [DealsService], exports: [DealsService] })
export class DealsModule {}
