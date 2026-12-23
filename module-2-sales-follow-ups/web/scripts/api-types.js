import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import openapiTS, { astToString } from 'openapi-typescript';

const contract = path.join(import.meta.dirname, '../../docs/api/openapi.yaml');
export const typesFile = path.join(import.meta.dirname, '../src/api/schema.d.ts');

/** The TypeScript types of the API contract. */
export async function apiTypes() {
  const note = '// Made from docs/api/openapi.yaml by "npm run types". Do not edit.\n';
  return note + astToString(await openapiTS(readFileSync(contract, 'utf8')));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(typesFile, await apiTypes());
}
