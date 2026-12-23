import type { Caller, FieldError } from '../domain/types.js';

export interface ErrorBody {
  statusCode: number;
  code: string;
  message: string;
  fields?: FieldError[];
  leadId?: string;
}

/** A request the API refuses; the error filter turns it into the answer. */
export class Refusal extends Error {
  constructor(readonly body: ErrorBody) {
    super(body.code);
  }
}

const refusal = (statusCode: number, code: string, message: string) => () =>
  new Refusal({ statusCode, code, message });

export const wrongSignIn = refusal(401, 'WRONG_SIGN_IN', 'Email or password is wrong');
export const notSignedIn = refusal(401, 'NOT_SIGNED_IN', 'Sign in to continue.');
export const ownerOnly = refusal(403, 'OWNER_ONLY', 'Only the owner can do this.');
export const leadNotFound = refusal(404, 'LEAD_NOT_FOUND', 'This lead was not found.');
export const leadClosed = refusal(409, 'LEAD_CLOSED', 'This lead is closed and cannot be changed.');
export const leadChanged = refusal(
  409,
  'LEAD_CHANGED',
  'This lead has changed since you opened it. Reload it and try again.',
);
export const stepNotAllowed = refusal(
  409,
  'STEP_NOT_ALLOWED',
  'The lead cannot move to this step.',
);
export const tooManyTries = refusal(
  429,
  'TOO_MANY_TRIES',
  'Too many wrong tries. Try again in 15 minutes.',
);

export const invalidFields = (fields: FieldError[]) =>
  new Refusal({
    statusCode: 422,
    code: 'INVALID_FIELDS',
    message: 'Some fields need attention.',
    fields,
  });

export interface PhoneHolder {
  id: string;
  name: string;
  salesperson: { name: string };
}

/** Only the owner learns whose lead has the phone (SR-10). */
export function phoneSaved(caller: Caller, holder?: PhoneHolder): Refusal {
  const forOwner = caller.role === 'OWNER' && holder;
  const message = forOwner
    ? `This phone is already on ${holder.name}'s lead, with ${holder.salesperson.name}.`
    : 'This phone is already saved. Ask the owner.';
  return new Refusal({
    statusCode: 409,
    code: 'PHONE_SAVED',
    message,
    fields: [{ field: 'phone', message }],
    ...(forOwner && { leadId: holder.id }),
  });
}

interface DatabaseError {
  code: string;
  constraint?: string;
}

const hasCode = (value: unknown): value is DatabaseError =>
  value instanceof Error && 'code' in value && typeof value.code === 'string';

/** The PostgreSQL error inside the data library's own error, if there is one. */
export function databaseError(error: unknown): DatabaseError | undefined {
  if (hasCode(error)) return error;
  return error instanceof Error && error.cause ? databaseError(error.cause) : undefined;
}

const UNIQUE_VIOLATION = '23505';

export const isPhoneTaken = (error: unknown): boolean => {
  const found = databaseError(error);
  return found?.code === UNIQUE_VIOLATION && found.constraint === 'leads_phone_unique';
};
