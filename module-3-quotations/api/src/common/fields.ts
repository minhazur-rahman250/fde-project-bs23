import { plainToInstance, Transform } from 'class-transformer';
import { registerDecorator, validate } from 'class-validator';
import { passwordProblem } from '../auth/password-rules.js';
import { fieldError, Refusal, type FieldCode, type FieldError } from './errors.js';

export const MAX_INT = 2_147_483_647;
export const MAX_NAME = 100;
export const MAX_TEXT = 1000;
const UUID = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/;

/** Gives the code of what is wrong with a value, or null when it is fine. */
export type Rule = (value: unknown) => FieldCode | null;

/** Checks a field with one rule, so that a wrong field has exactly one code. */
export const Check =
  (rule: Rule): PropertyDecorator =>
  (target, property) =>
    registerDecorator({
      name: 'rule',
      target: target.constructor,
      propertyName: property as string,
      validator: {
        validate: (value) => rule(value) === null,
        defaultMessage: (args) => rule(args?.value) ?? '',
      },
    });

/** Removes surrounding spaces and settles the Unicode form (NFC), which the search relies on. */
export const Tidy = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().normalize('NFC') : value,
  );

/** Values in an address arrive as text. */
export const ToNumber = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' && /^\d{1,10}$/.test(value) ? Number(value) : value,
  );

export const isId = (value: unknown): value is string =>
  typeof value === 'string' && UUID.test(value);

/** Required text. PostgreSQL cannot store the invisible NUL character. */
export const requiredText =
  (max: number): Rule =>
  (value) => {
    if (value === undefined || value === null || value === '') return 'REQUIRED';
    if (typeof value !== 'string' || value.includes('\0')) return 'NOT_VALID';
    return [...value].length > max ? 'TOO_LONG' : null;
  };

/** Required text of a certain form. */
export const textLike =
  (fits: (text: string) => boolean, code: FieldCode): Rule =>
  (value) => {
    if (value === undefined || value === null || value === '') return 'REQUIRED';
    return typeof value === 'string' && fits(value) ? null : code;
  };

/** Whole taka above 0. */
export const isAmount =
  (max: number): Rule =>
  (value) =>
    value === undefined || value === null
      ? 'REQUIRED'
      : wholeNumber(1, max, 'NOT_AN_AMOUNT')(value);

/** Text to search for; it may be missing or empty. */
export const optionalText: Rule = (value) =>
  value === undefined || typeof value === 'string' ? null : 'NOT_VALID';

/** Lets a field be left out; null does not count as left out. */
export const ifSent =
  (rule: Rule): Rule =>
  (value) =>
    value === undefined ? null : rule(value);

export const wholeNumber =
  (min: number, max: number, code: FieldCode = 'NOT_VALID'): Rule =>
  (value) =>
    Number.isInteger(value) && (value as number) >= min && (value as number) <= max ? null : code;

export const oneOf =
  (values: readonly unknown[]): Rule =>
  (value) =>
    values.includes(value) ? null : 'NOT_VALID';

type Class<T> = new () => T;

/** Checks that need more than the field itself: the caller, another field or the database. */
export type MoreChecks<T> = (value: T) => FieldError[] | Promise<FieldError[]>;

/** Checks a body or query and names every wrong field together, unknown ones included. */
export async function checkFields<T extends object>(
  type: Class<T>,
  value: unknown,
  more: MoreChecks<T> = () => [],
): Promise<T> {
  const isObject = typeof value === 'object' && value !== null && !Array.isArray(value);
  const input = plainToInstance(type, isObject ? value : {});
  const found = await validate(input, { whitelist: true, forbidNonWhitelisted: true });
  const errors = found.map((error) =>
    fieldError(error.property, (error.constraints?.rule ?? 'NOT_KNOWN') as FieldCode),
  );
  // A field keeps its first error.
  for (const error of await more(input)) {
    if (!errors.some(({ field }) => field === error.field)) errors.push(error);
  }
  if (errors.length > 0) throw new Refusal('INVALID_FIELDS', { fields: errors });
  return input;
}

export const isNewPassword: Rule = (value) => {
  if (value === undefined || value === null || value === '') return 'REQUIRED';
  return typeof value === 'string' ? passwordProblem(value) : 'NOT_VALID';
};
