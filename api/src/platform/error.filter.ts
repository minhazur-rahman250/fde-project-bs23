import { Catch, HttpException, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';
import { PinoLogger } from 'nestjs-pino';
import { ApiError, databaseError, invalid, notFound } from './errors.js';
import { errorKind } from './logger.js';

const LOCK_TIMEOUT = '55P03';

/** Turns every error into the fixed body; anything unexpected is a bare 500 (NFR-API-15). */
@Catch()
export class ErrorFilter implements ExceptionFilter {
  constructor(private readonly logger: PinoLogger) {}

  catch(error: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const answer = this.answerFor(error);
    response.status(answer.statusCode).json({
      statusCode: answer.statusCode,
      message: answer.message,
      ...(answer.errors && { errors: answer.errors }),
    });
  }

  private answerFor(error: unknown): ApiError {
    if (error instanceof ApiError) return error;
    if (databaseError(error)?.code === LOCK_TIMEOUT) {
      return new ApiError(409, 'Another change to this leave is in progress. Try again.');
    }
    const status = httpStatus(error);
    if (status === 404) return notFound();
    if (status === 413) return invalid([], 'The request can be at most 100 KB.');
    if (status >= 400 && status < 500) return invalid([], 'The request could not be read.');
    this.logger.error({ error: errorKind(error) }, 'unexpected error');
    return new ApiError(500, 'Something went wrong.');
  }
}

/** Nest errors and body-parser errors both carry a status. */
function httpStatus(error: unknown): number {
  if (error instanceof HttpException) return error.getStatus();
  const status = (error as { status?: unknown } | null)?.status;
  return typeof status === 'number' ? status : 500;
}
