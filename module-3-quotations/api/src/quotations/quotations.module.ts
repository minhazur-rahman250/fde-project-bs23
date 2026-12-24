import {
  Body,
  Controller,
  Get,
  HttpCode,
  Injectable,
  Module,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
  applyDecorators,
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
import { QuotationsRepository } from '../database/quotations.repository.js';
import { DealGuard } from '../deals/deal.guard.js';
import { OpenDealView } from '../deals/deal.view.js';
import { DealsModule } from '../deals/deals.module.js';
import type { Caller, Role } from '../domain/types.js';
import { MadeView } from './made.view.js';
import {
  ChangeLinesBody,
  lineErrors,
  NewQuotationBody,
  SeenBody,
  SendBackBody,
  sourceErrors,
} from './quotation.bodies.js';
import { WaitingPageView } from './quotation.view.js';
import { QuotationsService } from './quotations.service.js';

/** Answers 404 for a hidden, missing or malformed quotation before any field is checked. */
@Injectable()
export class QuotationGuard implements CanActivate {
  constructor(private readonly quotations: QuotationsRepository) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const { caller, params } = requestOf(context);
    const { id } = params;
    const isFound = isId(id) && (await this.quotations.findVisible(caller!, id));
    if (!isFound) throw new Refusal('NOT_FOUND');
    return true;
  }
}

/** What every step of one quotation has in common. It answers with the whole deal. */
const StepOf = (role: Role) =>
  applyDecorators(
    HttpCode(200),
    OnlyFor(role),
    UseGuards(QuotationGuard),
    ApiParam(ID),
    ApiOkResponse({ type: OpenDealView }),
    ApiSignedIn(403, 404, 409, 422),
  );

@ApiTags('Quotations')
@Controller('deals/:id/quotations')
export class DealQuotationsController {
  constructor(private readonly quotations: QuotationsService) {}

  @ApiOperation({ summary: 'Make the next version, from lines or from an earlier version' })
  @Post()
  @OnlyFor('SALESPERSON')
  @UseGuards(DealGuard)
  @ApiParam(ID)
  @ApiBody({ type: NewQuotationBody })
  @ApiCreatedResponse({ type: MadeView })
  @ApiSignedIn(403, 404, 409, 422)
  async makeQuotation(
    @CurrentCaller() caller: Caller,
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<MadeView> {
    return this.quotations.make(
      caller,
      id,
      await checkFields(NewQuotationBody, body, sourceErrors),
    );
  }
}

@ApiTags('Quotations')
@Controller('quotations')
export class QuotationsController {
  constructor(private readonly quotations: QuotationsService) {}

  @ApiOperation({ summary: 'The quotations that wait for approval, oldest first' })
  @Get('waiting')
  @OnlyFor('DIRECTOR')
  @ApiQuery({ type: PageQuery })
  @ApiOkResponse({ type: WaitingPageView })
  @ApiSignedIn(403, 422)
  async listWaiting(@Query() query: unknown): Promise<WaitingPageView> {
    return this.quotations.waiting(await checkFields(PageQuery, query));
  }

  @ApiOperation({ summary: 'Give a draft other lines; this removes an approval' })
  @Put(':id/lines')
  @StepOf('SALESPERSON')
  @ApiBody({ type: ChangeLinesBody })
  async changeLines(
    @CurrentCaller() caller: Caller,
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<OpenDealView> {
    const { lines, version } = await checkFields(ChangeLinesBody, body, lineErrors);
    return this.quotations.change(caller, id, lines, version);
  }

  @ApiOperation({ summary: 'Ask the director to approve a draft above 1,00,000 taka' })
  @Post(':id/ask')
  @StepOf('SALESPERSON')
  @ApiBody({ type: SeenBody })
  async askApproval(
    @CurrentCaller() caller: Caller,
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<OpenDealView> {
    return this.quotations.ask(caller, id, (await checkFields(SeenBody, body)).version);
  }

  @ApiOperation({ summary: 'Take a waiting quotation back, to change it' })
  @Post(':id/take-back')
  @StepOf('SALESPERSON')
  takeBack(@CurrentCaller() caller: Caller, @Param('id') id: string): Promise<OpenDealView> {
    return this.quotations.takeBack(caller, id);
  }

  @ApiOperation({ summary: 'Approve exactly the version that was opened' })
  @Post(':id/approve')
  @StepOf('DIRECTOR')
  @ApiBody({ type: SeenBody })
  async approve(
    @CurrentCaller() caller: Caller,
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<OpenDealView> {
    return this.quotations.approve(caller, id, (await checkFields(SeenBody, body)).version);
  }

  @ApiOperation({ summary: 'Send a waiting quotation back to its salesperson, with a comment' })
  @Post(':id/send-back')
  @StepOf('DIRECTOR')
  @ApiBody({ type: SendBackBody })
  async sendBack(
    @CurrentCaller() caller: Caller,
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<OpenDealView> {
    const { version, comment } = await checkFields(SendBackBody, body);
    return this.quotations.sendBack(caller, id, version, comment);
  }

  @ApiOperation({ summary: 'Mark a draft as sent to the customer; its 15 days begin' })
  @Post(':id/send')
  @StepOf('SALESPERSON')
  @ApiBody({ type: SeenBody })
  async send(
    @CurrentCaller() caller: Caller,
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<OpenDealView> {
    return this.quotations.send(caller, id, (await checkFields(SeenBody, body)).version);
  }

  @ApiOperation({ summary: 'The customer accepted: the deal is Won' })
  @Post(':id/accept')
  @StepOf('SALESPERSON')
  accept(@CurrentCaller() caller: Caller, @Param('id') id: string): Promise<OpenDealView> {
    return this.quotations.accept(caller, id);
  }

  @ApiOperation({ summary: 'The customer said no to this version; the deal stays open' })
  @Post(':id/reject')
  @StepOf('SALESPERSON')
  reject(@CurrentCaller() caller: Caller, @Param('id') id: string): Promise<OpenDealView> {
    return this.quotations.reject(caller, id);
  }
}

@Module({
  imports: [DealsModule],
  controllers: [DealQuotationsController, QuotationsController],
  providers: [QuotationsService],
})
export class QuotationsModule {}
