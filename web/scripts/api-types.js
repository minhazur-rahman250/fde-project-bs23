import { writeFileSync } from 'node:fs';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import openapiTS, { astToString } from 'openapi-typescript';

const contract = new URL('../../docs/api/openapi.yaml', import.meta.url);
export const typesFile = new URL('../src/api/schema.d.ts', import.meta.url);

/** The TypeScript types of the API contract. */
export async function apiTypes() {
  const note = '// Generated from docs/api/openapi.yaml by "npm run types". Do not edit.\n';
  return note + astToString(await openapiTS(contract));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(typesFile, await apiTypes());
}
