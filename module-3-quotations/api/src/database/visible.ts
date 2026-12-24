import { eq, type SQL } from 'drizzle-orm';
import type { Caller } from '../domain/types.js';
import { deals } from './schema.js';

/** The one place that says which deals, and so which quotations, a caller may see (SR-08). */
export const visibleTo = (caller: Caller): SQL | undefined =>
  caller.role === 'DIRECTOR' ? undefined : eq(deals.salespersonId, caller.id);
