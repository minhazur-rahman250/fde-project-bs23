/** What can be wrong with a field; the web app has words for each code. */
export const FIELD_CODES = {
  REQUIRED: 'Fill this in.',
  TOO_LONG: 'This text is too long.',
  TOO_SHORT: 'Use at least 8 characters.',
  WELL_KNOWN: 'This password is easy to guess. Choose another one.',
  WRONG_PASSWORD: 'This is not your present password.',
  WRONG_CODE: 'This code is wrong or too old.',
  NOT_VALID: 'This value is not valid.',
  NOT_KNOWN: 'This field cannot be set.',
  NOT_A_PHONE: 'Enter a Bangladesh phone number, such as 01711000000.',
  NOT_AN_AMOUNT: 'Enter an amount in whole taka, above 0 and not too high.',
  NOT_A_QUANTITY: 'Enter a whole number from 1 to 9,999.',
  NOT_A_MONTH: 'Choose a month, such as 2026-12.',
  NOT_ON_LIST: 'This product is not on the price list.',
  REPEATED: 'This product is in the quotation already.',
  TOO_MANY: 'A quotation has at most 50 products.',
} as const;
export type FieldCode = keyof typeof FIELD_CODES;

const REFUSALS = {
  WRONG_SIGN_IN: [401, 'The email or password is wrong.'],
  CODE_NEEDED: [401, 'Enter the code from your phone app.'],
  WRONG_CODE: [401, 'This code is wrong or too old.'],
  NOT_SIGNED_IN: [401, 'Sign in to continue.'],
  DIRECTOR_ONLY: [403, 'Only the director can do this.'],
  SALESPERSON_ONLY: [403, 'Only the salesperson of a deal can do this.'],
  NOT_FOUND: [404, 'This was not found.'],
  DEAL_CLOSED: [409, 'This deal is Won or Lost and cannot be changed.'],
  DEAL_CHANGED: [409, 'This deal has changed since you opened it. Reload it and try again.'],
  DRAFT_EXISTS: [409, 'This deal already has a quotation that is not sent yet.'],
  NOT_A_DRAFT: [409, 'Only a draft can be changed or sent.'],
  NOT_WAITING: [409, 'This quotation is not waiting for approval.'],
  NOT_SENT: [409, 'Only a sent quotation can be accepted or rejected.'],
  QUOTATION_EXPIRED: [409, 'This quotation has expired. Make a new version.'],
  QUOTATION_CHANGED: [409, 'This quotation has changed since you opened it. Look at it again.'],
  APPROVAL_NEEDED: [409, 'A total above 1,00,000 taka needs the approval of the director.'],
  APPROVAL_NOT_NEEDED: [409, 'This quotation can be sent without approval.'],
  NOTHING_LEFT: [409, 'None of these products is on the price list any more.'],
  PRODUCT_CHANGED: [409, 'This product has changed since you opened it. Reload it and try again.'],
  NAME_USED: [409, 'Another product has this name.'],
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

interface Details {
  fields?: FieldError[];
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
