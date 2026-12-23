import { Injectable, type ArgumentMetadata, type PipeTransform } from '@nestjs/common';
import { plainToInstance, Transform } from 'class-transformer';
import { registerDecorator, validate, type ValidationError } from 'class-validator';
import { isLocalDate } from '../domain/dates.js';
import type { FieldError } from '../domain/types.js';
import { invalid, notFound } from './errors.js';

const MAX_INT = 2_147_483_647;

/** A field rule: gives the message to show beside the field, or null when the value is fine. */
export type Rule = (value: unknown) => string | null;

/** Checks a field with one rule, so each bad field answers exactly one message. */
export function Check(rule: Rule): PropertyDecorator {
  return (target, property) =>
    registerDecorator({
      name: 'rule',
      target: target.constructor,
      propertyName: property as string,
      validator: {
        validate: (value) => rule(value) === null,
        defaultMessage: (args) => rule(args?.value) ?? '',
      },
    });
}

/** Trims both ends of a text before it is checked. */
export const Trim = () =>
  Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value));

/** Query values arrive as text; whole numbers become numbers. */
export const ToNumber = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' && /^\d{1,10}$/.test(value) ? Number(value) : value,
  );

export function text(max: number, missing: string, tooLong = missing): Rule {
  return (value) => {
    if (typeof value !== 'string' || value === '') return missing;
    // PostgreSQL cannot store the NUL character.
    if (value.includes('\0')) return 'Remove the characters that cannot be shown.';
    return [...value].length > max ? tooLong : null;
  };
}

export const optional =
  (rule: Rule): Rule =>
  (value) =>
    value === undefined ? null : rule(value);

export const orNull =
  (rule: Rule): Rule =>
  (value) =>
    value === null ? null : rule(value);

export const wholeNumber =
  (min: number, max: number, message: string): Rule =>
  (value) =>
    Number.isInteger(value) && (value as number) >= min && (value as number) <= max
      ? null
      : message;

export const recordId = (message: string): Rule => wholeNumber(1, MAX_INT, message);

export const oneOf =
  (values: readonly unknown[], message: string): Rule =>
  (value) =>
    values.includes(value) ? null : message;

export const calendarDate =
  (missing: string): Rule =>
  (value) => {
    if (value === undefined || value === null || value === '') return missing;
    return isLocalDate(value) ? null : 'Enter a date as YYYY-MM-DD.';
  };

type Class<T> = new () => T;

/** Checks that need more than one field; they see only the fields that passed their own rule. */
export type CrossCheck<T> = (value: Partial<T>) => FieldError[] | Promise<FieldError[]>;

/** Checks a body or query against its class and refuses unknown fields; 422 lists every bad field. */
export async function check<T extends object>(
  type: Class<T>,
  value: unknown,
  crossCheck?: CrossCheck<T>,
): Promise<T> {
  const plain = value ?? {};
  if (typeof plain !== 'object' || Array.isArray(plain)) {
    throw invalid([], 'Send the fields as a JSON object.');
  }
  const instance = plainToInstance(type, plain);
  const found = await validate(instance, { whitelist: true, forbidNonWhitelisted: true });
  const errors = found.map(toFieldError);
  if (crossCheck) {
    const bad = new Set(errors.map((error) => error.field));
    const good = Object.entries(instance).filter(([field]) => !bad.has(field));
    errors.push(...(await crossCheck(Object.fromEntries(good) as Partial<T>)));
  }
  if (errors.length > 0) throw invalid(errors);
  return instance;
}

function toFieldError(error: ValidationError): FieldError {
  const message = error.constraints?.rule ?? 'This field is not known.';
  return { field: error.property, message };
}

/** Applies `check` to every body and query typed with a class. */
@Injectable()
export class ValidationPipe implements PipeTransform {
  transform(value: unknown, { type, metatype }: ArgumentMetadata): unknown {
    const plainTypes: unknown[] = [String, Number, Boolean, Array, Object, undefined];
    if ((type !== 'body' && type !== 'query') || plainTypes.includes(metatype)) return value;
    return check(metatype as Class<object>, value);
  }
}

/** An id in the path that cannot exist answers the same 404 as a missing record. */
@Injectable()
export class IdPipe implements PipeTransform<string, number> {
  transform(value: string): number {
    const id = /^\d{1,10}$/.test(value) ? Number(value) : 0;
    if (id < 1 || id > MAX_INT) throw notFound();
    return id;
  }
}
