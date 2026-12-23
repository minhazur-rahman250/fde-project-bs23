import { afterAll, beforeAll, expect, test } from '@jest/globals';
import { readFileSync } from 'node:fs';
import { parse, stringify } from 'yaml';
import { buildDocument } from '../../src/platform/openapi.js';
import { TestApi } from './harness.js';

let api: TestApi;
beforeAll(async () => void (api = await TestApi.start()));
afterAll(() => api.stop());

const committed = () =>
  readFileSync(new URL('../../../docs/api/openapi.yaml', import.meta.url), 'utf8');

test('docs/api/openapi.yaml matches the code (run "npm run openapi" after a change)', () => {
  const generated: unknown = parse(stringify(buildDocument(api.app)));
  expect(parse(committed())).toEqual(generated);
});

test('describes every route with its answers and the token it needs', () => {
  const { paths } = buildDocument(api.app);
  const routes = Object.entries(paths).flatMap(([path, item]) =>
    Object.entries(item).map(([method, operation]) => ({
      route: `${method} ${path}`,
      ...(operation as { summary?: string; security?: object[]; responses: object }),
    })),
  );
  expect(routes).toHaveLength(23);
  for (const { route, summary, security, responses } of routes) {
    const open = ['post /auth/login', 'get /health'].includes(route);
    expect([route, Boolean(summary)]).toEqual([route, true]);
    expect([route, Boolean(security)]).toEqual([route, !open]);
    if (!open)
      expect([route, Object.keys(responses)]).toEqual([route, expect.arrayContaining(['401'])]);
  }
});
