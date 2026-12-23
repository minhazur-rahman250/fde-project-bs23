import type { IncomingMessage, ServerResponse } from 'node:http';
import { randomUUID } from 'node:crypto';
import type { Params } from 'nestjs-pino';
import type { DestinationStream } from 'pino';
import { databaseError } from './errors.js';

const PRIVATE_KEYS = new Set(
  ['password', 'password_hash', 'passwordHash', 'token', 'authorization', 'cookie']
    .concat(['name', 'email', 'reason', 'comment'])
    .map((key) => key.toLowerCase()),
);

/** Replaces private values at any depth (NFR-API-14). */
export function redact(value: unknown): unknown {
  if (value instanceof Error) return errorKind(value);
  if (Array.isArray(value)) return value.map(redact);
  if (value === null || typeof value !== 'object' || value instanceof Date) return value;
  // Requests, connections and the like can hold anything, and can point back at themselves.
  if (!isPlainObject(value)) return '[object]';
  return Object.fromEntries(
    Object.entries(value).map(([key, inner]) => [
      key,
      PRIVATE_KEYS.has(key.toLowerCase()) ? '[redacted]' : redact(inner),
    ]),
  );
}

const isPlainObject = (value: object): boolean => {
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
};

/** The request and response are left to their serializers, which pick a few safe fields. */
function redactEntry(entry: object): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(entry).map(([key, value]) =>
      key === 'req' || key === 'res'
        ? [key, value]
        : [key, PRIVATE_KEYS.has(key.toLowerCase()) ? '[redacted]' : redact(value)],
    ),
  );
}

/** Only the kind of an error is logged: messages can hold SQL parameters with personal data. */
export function errorKind(error: unknown): { kind: string; code?: string } {
  const kind = error instanceof Error ? error.name : typeof error;
  const code = databaseError(error)?.code;
  return code ? { kind, code } : { kind };
}

export function loggerOptions(level: string, stream?: DestinationStream): Params {
  const options = {
    level,
    genReqId: () => randomUUID(),
    formatters: { log: redactEntry },
    serializers: {
      // The query string is left out: a search holds a person's name.
      req: (req: IncomingMessage & { id: unknown }) => ({
        id: req.id,
        method: req.method,
        path: req.url?.split('?')[0],
      }),
      res: (res: ServerResponse) => ({ statusCode: res.statusCode }),
      err: errorKind,
    },
    wrapSerializers: false,
    // The error filter has already logged the kind of a 500.
    customErrorObject: (_req: unknown, _res: unknown, _err: unknown, entry: object) => entry,
    autoLogging: { ignore: (req: IncomingMessage) => req.url === '/health' },
  };
  return { pinoHttp: stream ? [options, stream] : options };
}
