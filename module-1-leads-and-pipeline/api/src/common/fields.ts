import { plainToInstance, Transform } from 'class-transformer';
import { registerDecorator, validate } from 'class-validator';
import type { FieldError } from '../domain/types.js';
import { invalidFields } from './errors.js';

export const NOT_VALID = 'This value is not valid.';
export const MAX_INT = 2_147_483_647;
const UUID = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/;

/** Gives the message to show beside a field, or null when the value is fine. */
export type Rule = (value: unknown) => string | null;

/** Checks a field with one rule, so that a wrong field has exactly one message. */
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

/** Removes surrounding spaces before the check. */
export const Trim = () =>
  Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value));

/** Values in an address arrive as text. */
export const ToNumber = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' && /^\d{1,10}$/.test(value) ? Number(value) : value,
  );

export const isId = (value: unknown): value is string =>
  typeof value === 'string' && UUID.test(value);

const isMissing = (value: unknown): boolean =>
  value === undefined || value === null || value === '';

/** Required text. PostgreSQL cannot store the invisible NUL character. */
export const requiredText =
  (max: number, missing: string): Rule =>
  (value) => {
    if (typeof value !== 'string' || value === '') return missing;
    if (value.includes('\0')) return NOT_VALID;
    return [...value].length > max ? `Use ${max.toLocaleString('en')} characters or fewer.` : null;
  };

export const optionalText =
  (max: number): Rule =>
  (value) =>
    isMissing(value) ? null : requiredText(max, NOT_VALID)(value);

/** Lets a field be left out; null does not count as left out. */
export const ifSent =
  (rule: Rule): Rule =>
  (value) =>
    value === undefined ? null : rule(value);

export const wholeNumber =
  (min: number, max: number, message: string): Rule =>
  (value) =>
    Number.isInteger(value) && (value as number) >= min && (value as number) <= max
      ? null
      : message;

export const oneOf =
  (values: readonly unknown[], message: string): Rule =>
  (value) =>
    values.includes(value) ? null : message;

type Class<T> = new () => T;

/** Checks that need more than the field itself: the caller, another field or the database. */
export type MoreChecks<T> = (value: T) => FieldError[] | Promise<FieldError[]>;

/** Checks a body or query and names every wrong field together. Unknown fields are dropped. */
export async function checkFields<T extends object>(
  type: Class<T>,
  value: unknown,
  more: MoreChecks<T> = () => [],
): Promise<T> {
  const isObject = typeof value === 'object' && value !== null && !Array.isArray(value);
  const input = plainToInstance(type, isObject ? value : {});
  const found = await validate(input, { whitelist: true });
  const errors = found.map((error) => ({
    field: error.property,
    message: error.constraints?.rule ?? NOT_VALID,
  }));
  // A field keeps its first message.
  for (const error of await more(input)) {
    if (!errors.some(({ field }) => field === error.field)) errors.push(error);
  }
  if (errors.length > 0) throw invalidFields(errors);
  return input;
}
