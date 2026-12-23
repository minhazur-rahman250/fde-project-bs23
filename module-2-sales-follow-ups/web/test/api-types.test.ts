import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { apiTypes, typesFile } from '../scripts/api-types.js';

test('the types match the API contract; run "npm run types" when this fails', async () => {
  const committed = readFileSync(typesFile, 'utf8').replaceAll('\r\n', '\n');
  expect(committed).toBe(await apiTypes());
});
