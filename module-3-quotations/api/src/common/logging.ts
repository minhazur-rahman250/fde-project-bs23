import { randomUUID } from 'node:crypto';
import type { Request, Response } from 'express';
import type { Params } from 'nestjs-pino';
import type { DestinationStream } from 'pino';
import type { SignedInRequest } from './access.js';

/** Never the full address: a search holds names and phones. */
const routeOf = (req: Request): string => {
  const route = req.route as { path?: unknown } | undefined;
  return typeof route?.path === 'string' ? route.path : 'unknown';
};

const line = (req: SignedInRequest, res: Response, value: { responseTime?: number }) => ({
  method: req.method,
  route: routeOf(req),
  status: res.statusCode,
  milliseconds: value.responseTime,
  userId: req.caller?.id,
});

/** One line for each request, without bodies, headers, tokens or full addresses. */
export function loggerOptions(level: string, stream?: DestinationStream): Params {
  const options = {
    level,
    // The computer's name can be a person's name.
    base: null,
    genReqId: () => randomUUID(),
    serializers: { req: (req: { id: unknown }) => ({ id: req.id }) },
    wrapSerializers: false,
    customSuccessObject: line,
    customErrorObject: (
      req: SignedInRequest,
      res: Response,
      _error: Error,
      value: { responseTime?: number },
    ) => line(req, res, value),
    autoLogging: { ignore: (req: { url?: string }) => req.url === '/health' },
  };
  return { pinoHttp: (stream ? [options, stream] : options) as Params['pinoHttp'] };
}
