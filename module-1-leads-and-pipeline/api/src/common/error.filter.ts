import {
  Catch,
  HttpStatus,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Response } from 'express';
import { databaseError, Refusal, type ErrorBody } from './errors.js';

const UNEXPECTED: ErrorBody = {
  statusCode: 500,
  code: 'UNEXPECTED',
  message: 'Something went wrong. Try again.',
};
const TOO_LARGE: ErrorBody = {
  statusCode: 413,
  code: 'TOO_LARGE',
  message: 'This request is too large.',
};
const BAD_REQUEST: ErrorBody = {
  statusCode: 400,
  code: 'BAD_REQUEST',
  message: 'This request could not be read.',
};
const NOT_FOUND: ErrorBody = {
  statusCode: 404,
  code: 'NOT_FOUND',
  message: 'This address was not found.',
};

/** The status the framework gave an error before any of our rules ran. */
function frameworkStatus(error: unknown): number {
  if (!(error instanceof Error)) return 500;
  const { status } = error as { status?: unknown };
  return typeof status === 'number' ? status : 500;
}

function toBody(error: unknown): ErrorBody {
  if (error instanceof Refusal) return error.body;
  const status = frameworkStatus(error);
  if (status === Number(HttpStatus.NOT_FOUND)) return NOT_FOUND;
  if (status === Number(HttpStatus.PAYLOAD_TOO_LARGE)) return TOO_LARGE;
  return status >= 400 && status < 500 ? BAD_REQUEST : UNEXPECTED;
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

  catch(error: unknown, host: ArgumentsHost): void {
    const body = toBody(error);
    if (body === UNEXPECTED) this.logger.error({ problem: describeError(error) });
    host.switchToHttp().getResponse<Response>().status(body.statusCode).json(body);
  }
}
