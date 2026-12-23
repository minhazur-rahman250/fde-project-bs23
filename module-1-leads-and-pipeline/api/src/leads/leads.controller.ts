import {
  Body,
  Controller,
  Get,
  HttpCode,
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
import { CurrentCaller, OwnerOnly } from '../common/access.js';
import { ApiSignedIn } from '../common/openapi.js';
import type { Caller } from '../domain/types.js';
import { EditLeadBody, HandOverBody, LeadQuery, MoveBody, NewLeadBody } from './lead.bodies.js';
import { LeadChecks } from './lead-checks.js';
import { LeadGuard } from './lead.guard.js';
import { LeadPageView, LeadView } from './lead.view.js';
import { LeadsService } from './leads.service.js';

const LEAD_ID = { name: 'id', format: 'uuid' };

@ApiTags('Leads')
@Controller('leads')
export class LeadsController {
  constructor(
    private readonly leads: LeadsService,
    private readonly checks: LeadChecks,
  ) {}

  @ApiOperation({
    summary: 'Find leads by name or phone, step, Waiting and salesperson; newest first',
  })
  @Get()
  @ApiQuery({ type: LeadQuery })
  @ApiOkResponse({ type: LeadPageView })
  @ApiSignedIn(422)
  async listLeads(@CurrentCaller() caller: Caller, @Query() query: unknown): Promise<LeadPageView> {
    return this.leads.search(caller, await this.checks.query(caller, query));
  }

  @ApiOperation({ summary: 'Save a new lead' })
  @Post()
  @ApiBody({ type: NewLeadBody })
  @ApiCreatedResponse({ type: LeadView })
  @ApiSignedIn(409, 422)
  async saveLead(@CurrentCaller() caller: Caller, @Body() body: unknown): Promise<LeadView> {
    return this.leads.create(caller, await this.checks.newLead(caller, body));
  }

  @ApiOperation({ summary: 'Open one lead' })
  @Get(':id')
  @UseGuards(LeadGuard)
  @ApiParam(LEAD_ID)
  @ApiOkResponse({ type: LeadView })
  @ApiSignedIn(404)
  openLead(@CurrentCaller() caller: Caller, @Param('id') id: string): Promise<LeadView> {
    return this.leads.open(caller, id);
  }

  @ApiOperation({ summary: 'Change details; fields that are not sent keep their value' })
  @Patch(':id')
  @UseGuards(LeadGuard)
  @ApiParam(LEAD_ID)
  @ApiBody({ type: EditLeadBody })
  @ApiOkResponse({ type: LeadView })
  @ApiSignedIn(404, 409, 422)
  async editLead(
    @CurrentCaller() caller: Caller,
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<LeadView> {
    return this.leads.edit(caller, id, await this.checks.edit(body));
  }

  @ApiOperation({ summary: 'Move a lead to its next step' })
  @Post(':id/step')
  @HttpCode(200)
  @UseGuards(LeadGuard)
  @ApiParam(LEAD_ID)
  @ApiBody({ type: MoveBody })
  @ApiOkResponse({ type: LeadView })
  @ApiSignedIn(404, 409, 422)
  async moveLead(
    @CurrentCaller() caller: Caller,
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<LeadView> {
    return this.leads.move(caller, id, await this.checks.move(body));
  }

  @ApiOperation({ summary: 'Give a lead to another salesperson (owner only)' })
  @Post(':id/hand-over')
  @HttpCode(200)
  @OwnerOnly()
  @UseGuards(LeadGuard)
  @ApiParam(LEAD_ID)
  @ApiBody({ type: HandOverBody })
  @ApiOkResponse({ type: LeadView })
  @ApiSignedIn(403, 404, 409, 422)
  async handOverLead(
    @CurrentCaller() caller: Caller,
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<LeadView> {
    const { salespersonId } = await this.checks.handOver(body);
    return this.leads.handOver(caller, id, salespersonId);
  }
}
