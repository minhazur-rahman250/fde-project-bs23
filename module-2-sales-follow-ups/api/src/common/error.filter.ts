import {
  Catch,
  HttpStatus,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Response } from 'express';
import type { SignedInRequest } from './access.js';
import { databaseError, errorBody, Refusal, type ErrorBody } from './errors.js';
import { SecurityLog } from './security-log.js';

/** The status the framework gave an error before any of our rules ran. */
function frameworkStatus(error: unknown): number {
  if (!(error instanceof Error)) return 500;
  const { status } = error as { status?: unknown };
  return typeof status === 'number' ? status : 500;
}

function toBody(error: unknown): ErrorBody {
  if (error instanceof Refusal) return error.body;
  const status = frameworkStatus(error);
  if (status === Number(HttpStatus.NOT_FOUND)) return errorBody('NOT_FOUND');
  if (status === Number(HttpStatus.PAYLOAD_TOO_LARGE)) return errorBody('TOO_LARGE');
  return errorBody(status >= 400 && status < 500 ? 'BAD_REQUEST' : 'UNEXPECTED');
}

/**
 * What the log may say about an error. Messages are left out, because a database message can hold
 * a phone or a name.
 */
export function describeError(error: unknown): object {
  if (!(error instanceof Error)) return { kind: typeof error };
  const found = databaseError(error);
  return {
    kind: error.name,
    ...(found && { databaseCode: found.code, constraint: found.constraint }),
    at: error.stack?.split('\n').filter((line) => /^\s+at /.test(line)),
  };
}

/** The only place that writes an error answer. */
@Catch()
export class ErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger('Errors');
  private readonly security = new SecurityLog();

  catch(error: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const { caller } = http.getRequest<SignedInRequest>();
    const body = toBody(error);
    if (body.code === 'UNEXPECTED') {
      this.logger.error({ msg: 'Unexpected error', problem: describeError(error) });
    }
    if (caller && (body.statusCode === 403 || body.statusCode === 404)) {
      this.security.record('ACCESS_REFUSED', caller.id);
    }
    http.getResponse<Response>().status(body.statusCode).json(body);
  }
}
