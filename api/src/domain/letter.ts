export const LETTER_FIELDS = [
  'decisionDate',
  'employeeName',
  'leaveType',
  'startDate',
  'endDate',
  'workingDays',
  'deciderName',
] as const;
export type LetterField = (typeof LETTER_FIELDS)[number];
export type LetterFields = Record<LetterField, string>;

export const LETTER_TEMPLATE = `Acme Textiles
Leave approval

Date: {{decisionDate}}

Dear {{employeeName}},

Your {{leaveType}} leave from {{startDate}} to {{endDate}} ({{workingDays}} working days) has been approved.

Approved by: {{deciderName}}`;

export type FilledLetter = { ok: true; text: string } | { ok: false; badFields: LetterField[] };

const hasBraces = (value: string) => value.includes('{{') || value.includes('}}');

/** Fills every placeholder, or names the fields that are empty or would leave braces (LET-2, LET-3). */
export function fillLetter(fields: LetterFields, template = LETTER_TEMPLATE): FilledLetter {
  const badFields = LETTER_FIELDS.filter((name) => !fields[name].trim() || hasBraces(fields[name]));
  if (badFields.length > 0) return { ok: false, badFields };
  // A replacer function keeps "$" in a value from being read as a pattern.
  const text = template.replace(/\{\{(\w+)\}\}/g, (_, name: LetterField) => fields[name]);
  return { ok: true, text };
}
