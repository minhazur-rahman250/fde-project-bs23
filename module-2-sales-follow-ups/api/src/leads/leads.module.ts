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
import { EditLeadBody, HandOverBody, LeadQuery, NewLeadBody } from './lead.bodies.js';
import { LeadGuard } from './lead.guard.js';
import { HistoryPageView, LeadPageView, LeadView } from './lead.view.js';
import { LeadsService } from './leads.service.js';

@ApiTags('Leads')
@Controller('leads')
export class LeadsController {
  constructor(private readonly leads: LeadsService) {}

  @ApiOperation({ summary: 'Find leads by part of the name or phone; newest first' })
  @Get()
  @ApiQuery({ type: LeadQuery })
  @ApiOkResponse({ type: LeadPageView })
  @ApiSignedIn(422)
  async listLeads(@CurrentCaller() caller: Caller, @Query() query: unknown): Promise<LeadPageView> {
    return this.leads.search(caller, await checkFields(LeadQuery, query));
  }

  @ApiOperation({ summary: 'Save a new lead' })
  @Post()
  @ApiBody({ type: NewLeadBody })
  @ApiCreatedResponse({ type: LeadView })
  @ApiSignedIn(422)
  async saveLead(@CurrentCaller() caller: Caller, @Body() body: unknown): Promise<LeadView> {
    const checked = await checkFields(NewLeadBody, body, ({ salespersonId }) =>
      this.leads.salespersonErrors(caller, salespersonId),
    );
    return this.leads.create(caller, checked);
  }

  @ApiOperation({ summary: 'Open one lead' })
  @Get(':id')
  @UseGuards(LeadGuard)
  @ApiParam(ID)
  @ApiOkResponse({ type: LeadView })
  @ApiSignedIn(404)
  openLead(@CurrentCaller() caller: Caller, @Param('id') id: string): Promise<LeadView> {
    return this.leads.open(caller, id);
  }

  @ApiOperation({ summary: 'Correct a lead; fields that are not sent keep their value' })
  @Patch(':id')
  @OnlyFor('SALESPERSON')
  @UseGuards(LeadGuard)
  @ApiParam(ID)
  @ApiBody({ type: EditLeadBody })
  @ApiOkResponse({ type: LeadView })
  @ApiSignedIn(403, 404, 409, 422)
  async editLead(
    @CurrentCaller() caller: Caller,
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<LeadView> {
    return this.leads.edit(caller, id, await checkFields(EditLeadBody, body));
  }

  @ApiOperation({ summary: 'Give a lead and its planned calls to another salesperson' })
  @Post(':id/hand-over')
  @HttpCode(200)
  @OnlyFor('MANAGER')
  @UseGuards(LeadGuard)
  @ApiParam(ID)
  @ApiBody({ type: HandOverBody })
  @ApiOkResponse({ type: LeadView })
  @ApiSignedIn(403, 404, 409, 422)
  async handOverLead(
    @CurrentCaller() caller: Caller,
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<LeadView> {
    const { salespersonId } = await checkFields(HandOverBody, body);
    return this.leads.handOver(caller, id, salespersonId);
  }

  @ApiOperation({ summary: 'Everything that happened to a lead, oldest first' })
  @Get(':id/history')
  @UseGuards(LeadGuard)
  @ApiParam(ID)
  @ApiQuery({ type: PageQuery })
  @ApiOkResponse({ type: HistoryPageView })
  @ApiSignedIn(404, 422)
  async leadHistory(@Param('id') id: string, @Query() query: unknown): Promise<HistoryPageView> {
    return this.leads.historyOf(id, await checkFields(PageQuery, query));
  }
}

@Module({ controllers: [LeadsController], providers: [LeadsService] })
export class LeadsModule {}
