import {
  Body,
  Controller,
  Get,
  HttpCode,
  Injectable,
  Module,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiProperty,
  ApiPropertyOptional,
  ApiTags,
} from '@nestjs/swagger';
import { and, ne } from 'drizzle-orm';
import { Database, type Db } from '../../database/database.js';
import { LeaveTypesRepository } from '../../database/repositories/leave-types.repository.js';
import {
  matching,
  QUEUE_ORDER,
  RequestsRepository,
  type RequestRecord,
} from '../../database/repositories/requests.repository.js';
import { leaveRequests } from '../../database/schema.js';
import { TransactionRunner } from '../../database/transaction-runner.js';
import { shortfallAtApproval, shortfallMessage } from '../../domain/balance.js';
import { decisionRight, nextStatus } from '../../domain/states.js';
import { Clock } from '../../platform/clock.js';
import { conflict, forbidden, notFound } from '../../platform/errors.js';
import { ApiSignedIn, PageOf } from '../../platform/openapi.js';
import { pageOf, pagingOf } from '../../platform/paging.js';
import { Check, IdPipe, text, Trim } from '../../platform/validation.js';
import { CurrentCaller, Roles, type Caller } from '../auth/caller.js';
import { ScopeService } from '../auth/scope.service.js';
import {
  LeaveRequestView,
  requestView,
  StatusQuery,
} from '../leave-requests/leave-requests.dto.js';

const NEEDED = 'A comment is required to reject.';
const TOO_LONG = 'The comment can be at most 500 characters.';
const comment = text(500, NEEDED, TOO_LONG);

export class ApproveDto {
  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 500 })
  @Trim()
  @Check((value) => (value === undefined || value === null || value === '' ? null : comment(value)))
  comment?: string | null;
}

export class RejectDto {
  @ApiProperty({ example: 'Line target week; please choose February', maxLength: 500 })
  @Trim()
  @Check(comment)
  comment!: string;
}

@Injectable()
export class ApprovalsService {
  constructor(
    private readonly database: Database,
    private readonly requests: RequestsRepository,
    private readonly types: LeaveTypesRepository,
    private readonly transactions: TransactionRunner,
    private readonly scope: ScopeService,
    private readonly clock: Clock,
  ) {}

  queue(caller: Caller, query: StatusQuery) {
    // A cancelled request needs no decision, so it is listed only when asked for.
    const status = query.status
      ? matching({ status: query.status })
      : ne(leaveRequests.status, 'cancelled');
    const where = and(this.scope.queue(caller), status);
    return this.requests.list(this.database.db, where, QUEUE_ORDER, pagingOf(query));
  }

  async decide(
    caller: Caller,
    id: number,
    action: 'approve' | 'reject',
    note: string | null,
  ): Promise<RequestRecord> {
    const seen = await this.decidable(this.database.db, caller, id);
    return this.transactions.forRequester(seen.employee.id, async (tx) => {
      // Read again under the lock: the request or the requester's team may have changed.
      const request = await this.decidable(tx, caller, id);
      const status = nextStatus(request.status, action);
      if (!status) throw conflict(`This request is already ${request.status}.`);
      if (action === 'approve') await this.checkBalance(tx, request);
      await this.requests.setStatus(tx, id, status);
      await this.requests.insertDecision(tx, {
        leaveRequestId: id,
        deciderUserId: caller.userId,
        outcome: action === 'approve' ? 'approved' : 'rejected',
        comment: note,
        decidedAt: this.clock.now(),
      });
      return (await this.requests.find(tx, id))!;
    });
  }

  /** The request, when this caller is the one who decides it (ACC-3 to ACC-7). */
  private async decidable(db: Db, caller: Caller, id: number): Promise<RequestRecord> {
    const request = await this.requests.find(db, id, this.scope.requests(caller));
    if (!request) throw notFound();
    const { employee } = request;
    const right = decisionRight(caller, { ...employee, userId: employee.id });
    if (right === 'own_request') throw forbidden('You cannot decide your own request.');
    if (right === 'not_hr_decision') throw forbidden('The line manager decides this request.');
    if (right === 'not_found') throw notFound();
    return request;
  }

  private async checkBalance(tx: Db, request: RequestRecord): Promise<void> {
    const years = request.parts.map((part) => part.year);
    const usages = await this.types.usage(tx, request.employee.id, request.leaveType.id, years);
    const shortfall = shortfallAtApproval(request.parts, usages);
    if (shortfall) {
      throw conflict(shortfallMessage(request.leaveType.name, shortfall, request.parts));
    }
  }
}

@ApiTags('Approvals')
@Controller()
export class ApprovalsController {
  constructor(private readonly approvals: ApprovalsService) {}

  @Get('approvals')
  @Roles('line_manager', 'hr_officer')
  @ApiOperation({ summary: 'Requests the caller decides, pending first' })
  @ApiOkResponse({ type: PageOf(LeaveRequestView) })
  @ApiSignedIn(403, 422)
  async listApprovals(@CurrentCaller() caller: Caller, @Query() query: StatusQuery) {
    return pageOf(query, await this.approvals.queue(caller, query), requestView);
  }

  @Post('leave-requests/:id/approve')
  @HttpCode(200)
  @Roles('line_manager', 'hr_officer')
  @ApiOperation({ summary: 'Approve a request, with an optional comment' })
  @ApiOkResponse({ type: LeaveRequestView })
  @ApiSignedIn(403, 404, 409, 422)
  async approveLeaveRequest(
    @CurrentCaller() caller: Caller,
    @Param('id', IdPipe) id: number,
    @Body() dto: ApproveDto,
  ): Promise<LeaveRequestView> {
    return requestView(await this.approvals.decide(caller, id, 'approve', dto.comment || null));
  }

  @Post('leave-requests/:id/reject')
  @HttpCode(200)
  @Roles('line_manager', 'hr_officer')
  @ApiOperation({ summary: 'Reject a request with a comment' })
  @ApiOkResponse({ type: LeaveRequestView })
  @ApiSignedIn(403, 404, 409, 422)
  async rejectLeaveRequest(
    @CurrentCaller() caller: Caller,
    @Param('id', IdPipe) id: number,
    @Body() dto: RejectDto,
  ): Promise<LeaveRequestView> {
    return requestView(await this.approvals.decide(caller, id, 'reject', dto.comment));
  }
}

@Module({ controllers: [ApprovalsController], providers: [ApprovalsService] })
export class ApprovalsModule {}
