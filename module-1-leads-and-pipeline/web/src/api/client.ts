import createClient from 'openapi-fetch';
import { expireSession, session } from '../lib/session.js';
import type { paths } from './schema.js';
import type { ErrorAnswer } from './types.js';

const NO_ANSWER = 'The app could not reach the server. Check the connection and try again.';

/** Every way a request can fail, with words to show. Status 0 means that no answer came. */
export class ApiError extends Error {
  readonly fields: Record<string, string>;

  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    fields: ErrorAnswer['fields'] = [],
    readonly leadId?: string,
  ) {
    super(message);
    this.fields = Object.fromEntries(fields.map((error) => [error.field, error.message]));
  }
}

const isErrorAnswer = (value: unknown): value is ErrorAnswer =>
  typeof value === 'object' && value !== null && 'code' in value && 'message' in value;

const client = createClient<paths>({
  baseUrl: `${window.location.origin}/api`,
  fetch: (request) => fetch(request),
});

client.use({
  onRequest({ request }) {
    const token = session.get()?.token;
    if (token) request.headers.set('authorization', `Bearer ${token}`);
    return request;
  },
});

interface Answer<T> {
  data?: T;
  error?: unknown;
  response: Response;
}

/** Sends a request and gives its data, or throws an ApiError. */
export async function call<T>(send: (api: typeof client) => Promise<Answer<T>>): Promise<T> {
  const token = session.get()?.token;
  const answer = await send(client).catch(() => null);
  if (!answer) throw new ApiError(0, 'NO_ANSWER', NO_ANSWER);
  if (answer.response.ok) return answer.data as T;
  const { status } = answer.response;
  // A late answer to an older token must not end a newer session.
  if (status === 401 && token && token === session.get()?.token) {
    expireSession(window.location.pathname + window.location.search);
  }
  const { error } = answer;
  if (!isErrorAnswer(error)) throw new ApiError(status, 'NO_ANSWER', NO_ANSWER);
  throw new ApiError(status, error.code, error.message, error.fields, error.leadId);
}

export const signIn = (email: string, password: string) =>
  call((api) => api.POST('/auth/login', { body: { email, password } }));
