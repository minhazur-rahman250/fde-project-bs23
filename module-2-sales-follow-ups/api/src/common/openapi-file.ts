import { fileURLToPath } from 'node:url';
import type { INestApplication } from '@nestjs/common';
import { stringify } from 'yaml';
import { buildDocument } from './openapi.js';

/** The same file seen from src/common and from dist/common. */
export const openapiFile = fileURLToPath(
  new URL('../../../docs/api/openapi.yaml', import.meta.url),
);

export const openapiText = (app: INestApplication): string =>
  `# Made from the code by "npm run openapi" in api/. Do not edit.\n${stringify(buildDocument(app), { aliasDuplicateObjects: false })}`;
