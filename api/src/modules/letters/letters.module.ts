import { Controller, Get, Injectable, Module, Param, StreamableFile } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiProduces, ApiTags } from '@nestjs/swagger';
import { PinoLogger } from 'nestjs-pino';
import { Database } from '../../database/database.js';
import {
  RequestsRepository,
  type RequestRecord,
} from '../../database/repositories/requests.repository.js';
import { formatDate } from '../../domain/dates.js';
import { fillLetter, type LetterFields } from '../../domain/letter.js';
import { dhakaDate } from '../../platform/clock.js';
import { notFound } from '../../platform/errors.js';
import { ApiSignedIn } from '../../platform/openapi.js';
import { IdPipe } from '../../platform/validation.js';
import { CurrentCaller, type Caller } from '../auth/caller.js';
import { ChromiumLetterPrinter, letterFailed, LetterPrinter } from './letter-printer.js';

const snakeCase = (name: string) => name.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

function letterFields(request: RequestRecord): LetterFields {
  const { decision } = request;
  return {
    decisionDate: decision ? formatDate(dhakaDate(decision.decidedAt)) : '',
    employeeName: request.employee.name,
    leaveType: request.leaveType.name,
    startDate: formatDate(request.startDate),
    endDate: formatDate(request.endDate),
    workingDays: String(request.workingDays),
    deciderName: decision?.decider.name ?? '',
  };
}

@Injectable()
export class LettersService {
  constructor(
    private readonly database: Database,
    private readonly requests: RequestsRepository,
    private readonly printer: LetterPrinter,
    private readonly logger: PinoLogger,
  ) {}

  /** Printed from the saved data at each download, for the requester, the decider and HR (ACC-9). */
  async letter(caller: Caller, id: number): Promise<Buffer> {
    const request = await this.requests.find(this.database.db, id);
    const people = [request?.employee.id, request?.decision?.decider.id];
    if (!request || !(caller.role === 'hr_officer' || people.includes(caller.userId))) {
      throw notFound();
    }
    if (request.status !== 'approved') throw notFound('No letter: this request is not approved.');
    const letter = fillLetter(letterFields(request));
    if (!letter.ok) {
      this.logger.error({ fields: letter.badFields.map(snakeCase) }, 'letter field missing');
      throw letterFailed();
    }
    return this.printer.print(letter.text);
  }
}

@ApiTags('Letters')
@Controller('leave-requests')
export class LettersController {
  constructor(private readonly letters: LettersService) {}

  @Get(':id/letter')
  @ApiOperation({ summary: 'The approval letter as a PDF' })
  @ApiProduces('application/pdf')
  @ApiOkResponse({ schema: { type: 'string', format: 'binary' } })
  @ApiSignedIn(404, 500)
  async downloadLetter(
    @CurrentCaller() caller: Caller,
    @Param('id', IdPipe) id: number,
  ): Promise<StreamableFile> {
    return new StreamableFile(await this.letters.letter(caller, id), {
      type: 'application/pdf',
      disposition: `attachment; filename="leave-letter-${id}.pdf"`,
    });
  }
}

@Module({
  controllers: [LettersController],
  providers: [LettersService, { provide: LetterPrinter, useClass: ChromiumLetterPrinter }],
})
export class LettersModule {}
