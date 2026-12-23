import { Body, Controller, Get, HttpCode, Module, Param, Post, Query } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiSignedIn, PageOf } from '../../platform/openapi.js';
import { pageOf } from '../../platform/paging.js';
import { IdPipe } from '../../platform/validation.js';
import { CurrentCaller, Roles, type Caller } from '../auth/caller.js';
import {
  CreateLeaveRequestDto,
  LeaveRequestView,
  ListRequestsQuery,
  PreviewDto,
  PreviewView,
  requestView,
} from './leave-requests.dto.js';
import { LeaveRequestsService } from './leave-requests.service.js';

@ApiTags('Leave requests')
@Controller('leave-requests')
export class LeaveRequestsController {
  constructor(private readonly requests: LeaveRequestsService) {}

  @Post('preview')
  @HttpCode(200)
  @Roles('employee', 'line_manager')
  @ApiOperation({ summary: 'Working days and days left for some dates; saves nothing' })
  @ApiBody({ type: PreviewDto })
  @ApiOkResponse({ type: PreviewView })
  @ApiSignedIn(403, 422)
  previewLeaveRequest(
    @CurrentCaller() caller: Caller,
    @Body() body: unknown,
  ): Promise<PreviewView> {
    return this.requests.preview(caller, body);
  }

  @Post()
  @Roles('employee', 'line_manager')
  @ApiOperation({ summary: 'Apply for leave' })
  @ApiBody({ type: CreateLeaveRequestDto })
  @ApiCreatedResponse({ type: LeaveRequestView })
  @ApiSignedIn(403, 409, 422)
  async createLeaveRequest(
    @CurrentCaller() caller: Caller,
    @Body() body: unknown,
  ): Promise<LeaveRequestView> {
    return requestView(await this.requests.create(caller, body));
  }

  @Get()
  @ApiOperation({ summary: 'Requests the caller may see: own, own team, or all for HR' })
  @ApiOkResponse({ type: PageOf(LeaveRequestView) })
  @ApiSignedIn(422)
  async listLeaveRequests(@CurrentCaller() caller: Caller, @Query() query: ListRequestsQuery) {
    return pageOf(query, await this.requests.list(caller, query), requestView);
  }

  @Get(':id')
  @ApiOperation({ summary: 'One request' })
  @ApiOkResponse({ type: LeaveRequestView })
  @ApiSignedIn(404)
  async getLeaveRequest(
    @CurrentCaller() caller: Caller,
    @Param('id', IdPipe) id: number,
  ): Promise<LeaveRequestView> {
    return requestView(await this.requests.get(caller, id));
  }

  @Post(':id/cancel')
  @HttpCode(200)
  @ApiOperation({ summary: 'Cancel my pending request' })
  @ApiOkResponse({ type: LeaveRequestView })
  @ApiSignedIn(404, 409)
  async cancelLeaveRequest(
    @CurrentCaller() caller: Caller,
    @Param('id', IdPipe) id: number,
  ): Promise<LeaveRequestView> {
    return requestView(await this.requests.cancel(caller, id));
  }
}

@Module({ controllers: [LeaveRequestsController], providers: [LeaveRequestsService] })
export class LeaveRequestsModule {}
