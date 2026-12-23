import createClient, { type Middleware } from 'openapi-fetch';
import { currentSession, expire } from '../session/session';
import type { paths } from './schema';

export const UNREACHABLE = 'The server could not be reached. Check your connection and try again.';

/** Any answer that is not a success. Status 0 means no answer came. */
export class ApiFailure extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

const bearer = 'Bearer ';

const session: Middleware = {
  onRequest({ request }) {
    const token = currentSession().session?.token;
    if (token) request.headers.set('authorization', bearer + token);
    return request;
  },
  onResponse({ request, response }) {
    const header = request.headers.get('authorization');
    if (response.status === 401 && header) expire(header.slice(bearer.length));
  },
};

export const api = createClient<paths>({
  baseUrl: new URL(
    (import.meta.env.VITE_API_URL as string | undefined) ?? '/api',
    window.location.origin,
  ).href,
  // Looked up at each call, so tests can stand in for the network.
  fetch: (request) => globalThis.fetch(request),
});
api.use(session);

interface ErrorBody {
  message?: string;
  errors?: { field: string; message: string }[];
}

function failureOf(status: number, body: unknown): ApiFailure {
  // A proxy with no API behind it answers with a page instead of the API's error body.
  const { message, errors } = (typeof body === 'object' && body ? body : {}) as ErrorBody;
  if (!message) return new ApiFailure(status, UNREACHABLE);
  const fields = Object.fromEntries((errors ?? []).map((error) => [error.field, error.message]));
  return new ApiFailure(status, message, fields);
}

interface Result<T> {
  data?: T;
  error?: unknown;
  response: Response;
}

/** The data of a successful answer; everything else is thrown as an ApiFailure. */
export async function answer<T>(call: Promise<Result<T>>): Promise<T> {
  let result: Result<T>;
  try {
    result = await call;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiFailure(0, UNREACHABLE);
  }
  if (!result.response.ok) throw failureOf(result.response.status, result.error);
  return result.data as T;
}

export const asFailure = (error: unknown): ApiFailure =>
  error instanceof ApiFailure ? error : new ApiFailure(500, 'Something went wrong.');
