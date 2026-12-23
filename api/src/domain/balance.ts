import type { YearPart, YearUsage } from './types.js';

export interface Shortfall {
  year: number;
  available: number;
  requested: number;
}

export interface EmployeeUsage {
  name: string;
  usedDays: number;
}

export const balanceDays = (usage: YearUsage): number => usage.yearlyDays - usage.approvedDays;

export const availableDays = (usage: YearUsage): number => balanceDays(usage) - usage.pendingDays;

function firstShortfall(
  parts: YearPart[],
  usages: YearUsage[],
  free: (usage: YearUsage) => number,
): Shortfall | null {
  for (const part of parts) {
    const usage = usages.find((u) => u.year === part.year);
    const available = usage ? free(usage) : 0;
    if (part.workingDays > available) {
      return { year: part.year, available, requested: part.workingDays };
    }
  }
  return null;
}

/** At submit, pending days are held, so each part must fit the available days (BAL-2). */
export const shortfallAtSubmit = (parts: YearPart[], usages: YearUsage[]): Shortfall | null =>
  firstShortfall(parts, usages, availableDays);

/** At approval the request itself is pending, so each part must fit the balance (BAL-3). */
export const shortfallAtApproval = (parts: YearPart[], usages: YearUsage[]): Shortfall | null =>
  firstShortfall(parts, usages, balanceDays);

export function shortfallMessage(type: string, shortfall: Shortfall, parts: YearPart[]): string {
  const where = parts.length > 1 ? ` in ${shortfall.year}` : '';
  return `Not enough ${type} leave${where}: ${shortfall.available} days available, ${shortfall.requested} requested`;
}

/** Employees whose approved plus pending days are above the new yearly days (HR-5). */
export const employeesAbove = (newDays: number, usages: EmployeeUsage[]): EmployeeUsage[] =>
  usages.filter((usage) => usage.usedDays > newDays);

export function employeesAboveMessage(above: EmployeeUsage[]): string {
  const names = above.map((u) => `${u.name} (${u.usedDays} days approved or pending)`);
  return `These employees already use more days: ${names.join(', ')}`;
}
