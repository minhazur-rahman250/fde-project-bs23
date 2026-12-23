import { eq, sql, type SQL } from 'drizzle-orm';
import type { Caller } from '../domain/types.js';
import { leads } from './schema.js';

/** The one place that says which leads, and so which calls, a caller may see (SR-11). */
export const visibleTo = (caller: Caller): SQL | undefined =>
  caller.role === 'MANAGER' ? undefined : eq(leads.salespersonId, caller.id);

const containing = (text: string): string => `%${text.replace(/[\\%_]/g, '\\$&')}%`;

/** Part of a name, whatever its capitals or Unicode form. */
export const nameHas = (text: string): SQL =>
  sql`normalize(${leads.name}, NFC) ilike ${containing(text.normalize('NFC'))}`;
