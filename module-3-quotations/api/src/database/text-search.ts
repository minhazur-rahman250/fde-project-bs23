import { sql, type SQL } from 'drizzle-orm';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';

const containing = (text: string): string => `%${text.replace(/[\\%_]/g, '\\$&')}%`;

/** Part of a text, whatever its capitals or Unicode form. */
export const has = (column: AnyPgColumn, text: string): SQL =>
  // PostgreSQL text never holds the NUL character, so nothing can match it.
  text.includes('\0')
    ? sql`false`
    : sql`normalize(${column}, NFC) ilike ${containing(text.normalize('NFC'))}`;
