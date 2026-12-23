import {
  Body,
  Controller,
  Get,
  HttpCode,
  Module,
  Param,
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
import { LeadGuard } from '../leads/lead.guard.js';
import { CallQuery, DoneBody, MoveCallBody, NewCallBody, ReasonBody } from './call.bodies.js';
import { CallGuard } from './call.guard.js';
import { CallListView, CallPageView, CallView } from './call.view.js';
import { CallsService } from './calls.service.js';

@ApiTags('Calls')
@Controller('leads/:id/calls')
@UseGuards(LeadGuard)
export class LeadCallsController {
  constructor(private readonly calls: CallsService) {}

  @ApiOperation({ summary: 'The calls of a lead: planned ones first, then finished ones' })
  @Get()
  @ApiParam(ID)
  @ApiQuery({ type: PageQuery })
  @ApiOkResponse({ type: CallPageView })
  @ApiSignedIn(404, 422)
  async leadCalls(@Param('id') id: string, @Query() query: unknown): Promise<CallPageView> {
    return this.calls.ofLead(id, await checkFields(PageQuery, query));
  }

  @ApiOperation({ summary: 'Plan a call or a meeting' })
  @Post()
  @OnlyFor('SALESPERSON')
  @ApiParam(ID)
  @ApiBody({ type: NewCallBody })
  @ApiCreatedResponse({ type: CallView })
  @ApiSignedIn(403, 404, 409, 422)
  async planCall(
    @CurrentCaller() caller: Caller,
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<CallView> {
    const checked = await checkFields(NewCallBody, body, (input) => this.calls.timeErrors(input));
    return this.calls.plan(caller, id, checked);
  }
}

@ApiTags('Calls')
@Controller('calls')
export class CallsController {
  constructor(private readonly calls: CallsService) {}

  @ApiOperation({ summary: 'One list of calls, with the counts of all lists' })
  @Get()
  @ApiQuery({ type: CallQuery })
  @ApiOkResponse({ type: CallListView })
  @ApiSignedIn(422)
  async listCalls(@CurrentCaller() caller: Caller, @Query() query: unknown): Promise<CallListView> {
    return this.calls.list(caller, await checkFields(CallQuery, query));
  }

  @ApiOperation({ summary: 'Move a planned call; the old date stays in the history' })
  @Post(':id/move')
  @HttpCode(200)
  @OnlyFor('SALESPERSON')
  @UseGuards(CallGuard)
  @ApiParam(ID)
  @ApiBody({ type: MoveCallBody })
  @ApiOkResponse({ type: CallView })
  @ApiSignedIn(403, 404, 409, 422)
  async moveCall(
    @CurrentCaller() caller: Caller,
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<CallView> {
    const checked = await checkFields(MoveCallBody, body, (input) => this.calls.timeErrors(input));
    return this.calls.move(caller, id, checked);
  }

  @ApiOperation({ summary: 'Mark a planned call Done, with what happened' })
  @Post(':id/done')
  @HttpCode(200)
  @OnlyFor('SALESPERSON')
  @UseGuards(CallGuard)
  @ApiParam(ID)
  @ApiBody({ type: DoneBody })
  @ApiOkResponse({ type: CallView })
  @ApiSignedIn(403, 404, 409, 422)
  async finishCall(
    @CurrentCaller() caller: Caller,
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<CallView> {
    const { whatHappened } = await checkFields(DoneBody, body);
    return this.calls.finish(caller, id, 'DONE', whatHappened);
  }

  @ApiOperation({ summary: 'Cancel a planned call, with a reason' })
  @Post(':id/cancel')
  @HttpCode(200)
  @OnlyFor('SALESPERSON')
  @UseGuards(CallGuard)
  @ApiParam(ID)
  @ApiBody({ type: ReasonBody })
  @ApiOkResponse({ type: CallView })
  @ApiSignedIn(403, 404, 409, 422)
  async cancelCall(
    @CurrentCaller() caller: Caller,
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<CallView> {
    const { reason } = await checkFields(ReasonBody, body);
    return this.calls.finish(caller, id, 'CANCELLED', reason);
  }
}

@Module({ controllers: [LeadCallsController, CallsController], providers: [CallsService] })
export class CallsModule {}
