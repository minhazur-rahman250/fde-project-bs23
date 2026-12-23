// @vitest-environment node
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { apiTypes, typesFile } from '../../scripts/api-types.js';

test('src/api/schema.d.ts matches docs/api/openapi.yaml (run "npm run types" after a change)', async () => {
  expect(readFileSync(typesFile, 'utf8').replaceAll('\r\n', '\n')).toBe(await apiTypes());
});
