/** What can be wrong with a field; the web app has words for each code. */
export const FIELD_CODES = {
  REQUIRED: 'Fill this in.',
  TOO_LONG: 'This text is too long.',
  TOO_SHORT: 'Use at least 8 characters.',
  WELL_KNOWN: 'This password is easy to guess. Choose another one.',
  WRONG_PASSWORD: 'This is not your present password.',
  WRONG_CODE: 'This code is wrong or too old.',
  NOT_VALID: 'This value is not valid.',
  NOT_A_PHONE: 'Enter a Bangladesh phone number, such as 01711000000.',
  NOT_A_DATE: 'Choose a date.',
  NOT_A_TIME: 'Choose a time.',
  NOT_AN_EMAIL: 'Enter an email address, such as sumi@acme.test.',
  IN_PAST: 'This time is in the past.',
  TOO_FAR: 'Choose a date within one year.',
  SAME_TIME: 'The call already has this time.',
  CHOOSE_SALESPERSON: 'Choose an active salesperson.',
  SAME_SALESPERSON: 'The lead is already with this salesperson.',
  NOT_YOURS: 'You can only save leads for yourself.',
} as const;
export type FieldCode = keyof typeof FIELD_CODES;

const REFUSALS = {
  WRONG_SIGN_IN: [401, 'The email or password is wrong.'],
  CODE_NEEDED: [401, 'Enter the code from your phone app.'],
  WRONG_CODE: [401, 'This code is wrong or too old.'],
  NOT_SIGNED_IN: [401, 'Sign in to continue.'],
  MANAGER_ONLY: [403, 'Only the manager can do this.'],
  SALESPERSON_ONLY: [403, 'Only the salesperson of a lead can do this.'],
  NOT_FOUND: [404, 'This was not found.'],
  TIME_TAKEN: [409, 'There is already a call at this time.'],
  CALLS_CLASH: [409, 'The new salesperson already has calls at these times. Nothing was moved.'],
  CALL_FINISHED: [409, 'This call is finished and cannot be changed.'],
  LEAD_CHANGED: [409, 'This lead has changed since you opened it. Reload it and try again.'],
  EMAIL_USED: [409, 'Another account has this email.'],
  HAS_PLANNED_CALLS: [409, 'Hand over the planned calls of this salesperson first.'],
  TWO_STEP_IS_ON: [409, 'Two-step sign-in is already on.'],
  TWO_STEP_NOT_STARTED: [409, 'Two-step sign-in is not on.'],
  INVALID_FIELDS: [422, 'Some fields need attention.'],
  TOO_MANY_TRIES: [429, 'Too many wrong tries. Try again in 15 minutes.'],
  BAD_REQUEST: [400, 'This request could not be read.'],
  TOO_LARGE: [413, 'This request is too large.'],
  UNEXPECTED: [500, 'Something went wrong. Try again.'],
} as const;
export type RefusalCode = keyof typeof REFUSALS;
export const REFUSAL_CODES = Object.keys(REFUSALS) as RefusalCode[];

export interface FieldError {
  field: string;
  code: FieldCode;
  message: string;
}

/** A time that is taken, and the lead whose call has it. */
export interface Clash {
  dueAt: Date;
  lead: { id: string; name: string };
}

interface Details {
  fields?: FieldError[];
  clashes?: Clash[];
  plannedCalls?: number;
}

export interface ErrorBody extends Details {
  statusCode: number;
  code: RefusalCode;
  message: string;
}

export const errorBody = (code: RefusalCode, details: Details = {}): ErrorBody => {
  const [statusCode, message] = REFUSALS[code];
  return { statusCode, code, message, ...details };
};

/** A request the API refuses; the error filter turns it into the answer. */
export class Refusal extends Error {
  readonly body: ErrorBody;

  constructor(code: RefusalCode, details?: Details) {
    super(code);
    this.body = errorBody(code, details);
  }
}

export const fieldError = (field: string, code: FieldCode): FieldError => ({
  field,
  code,
  message: FIELD_CODES[code],
});

export const wrongField = (field: string, code: FieldCode): Refusal =>
  new Refusal('INVALID_FIELDS', { fields: [fieldError(field, code)] });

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

export const breaksUnique = (error: unknown, constraint: string): boolean => {
  const found = databaseError(error);
  return found?.code === UNIQUE_VIOLATION && found.constraint === constraint;
};
