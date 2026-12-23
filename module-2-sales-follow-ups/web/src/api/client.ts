import createClient from 'openapi-fetch';
import { endSession, expireSession, session } from '../lib/session.js';
import type { TextKey } from '../words/en.js';
import type { paths } from './schema.js';
import type { Clash, ErrorAnswer, FieldCode } from './types.js';

/** Every way a request can fail. The page finds the words for the codes. */
export class ApiError extends Error {
  /** The text that says what went wrong. */
  readonly text: TextKey;
  readonly fields: Partial<Record<string, FieldCode>>;
  readonly clashes: Clash[];

  constructor(
    /** 0 means that no answer came. */
    readonly status: number,
    readonly answer: ErrorAnswer | null,
  ) {
    super(answer?.code ?? 'NO_ANSWER');
    this.text = answer ? `error.${answer.code}` : 'noAnswer';
    this.fields = Object.fromEntries(
      (answer?.fields ?? []).map(({ field, code }) => [field, code]),
    );
    this.clashes = answer?.clashes ?? [];
  }

  get code() {
    return this.answer?.code;
  }
}

const isErrorAnswer = (value: unknown): value is ErrorAnswer =>
  typeof value === 'object' && value !== null && 'code' in value;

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
  if (!answer) throw new ApiError(0, null);
  if (answer.response.ok) return answer.data as T;
  const { status } = answer.response;
  // A late answer to an older token must not end a newer session.
  if (status === 401 && token && token === session.get()?.token) {
    expireSession(window.location.pathname + window.location.search);
  }
  throw new ApiError(status, isErrorAnswer(answer.error) ? answer.error : null);
}

export const signIn = (email: string, password: string, code?: string) =>
  call((api) => api.POST('/auth/sign-in', { body: { email, password, ...(code && { code }) } }));

/** Ends the session on the server; without a connection it still ends in this tab. */
export async function signOut(): Promise<void> {
  await call((api) => api.POST('/auth/sign-out')).catch(() => undefined);
  endSession();
}
