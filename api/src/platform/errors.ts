import type { FieldError } from '../domain/types.js';

/** An answer the caller is meant to see, with the fixed error body. */
export class ApiError extends Error {
  override name = 'ApiError';

  constructor(
    readonly statusCode: number,
    message: string,
    readonly errors?: FieldError[],
  ) {
    super(message);
  }
}

export const unauthorized = (message = 'Sign in to continue.') => new ApiError(401, message);
export const forbidden = (message = 'You are not allowed to do this.') =>
  new ApiError(403, message);
export const notFound = (message = 'Not found.') => new ApiError(404, message);
export const conflict = (message: string) => new ApiError(409, message);
export const invalid = (errors: FieldError[], message = 'Some fields need attention.') =>
  new ApiError(422, message, errors);

/** The PostgreSQL error behind a failed query; Drizzle wraps it as the cause. */
export function databaseError(error: unknown): { code?: string; constraint?: string } | null {
  for (let e = error; e instanceof Error; e = e.cause) {
    if ('code' in e && typeof e.code === 'string') return e as { code: string };
  }
  return null;
}

/** Runs a write and answers 409 when it breaks one of the named unique constraints. */
export async function conflictOn<T>(
  messages: Record<string, string>,
  work: () => Promise<T>,
): Promise<T> {
  try {
    return await work();
  } catch (error) {
    const cause = databaseError(error);
    const message = cause?.code === '23505' ? messages[cause.constraint ?? ''] : undefined;
    throw message ? conflict(message) : error;
  }
}
