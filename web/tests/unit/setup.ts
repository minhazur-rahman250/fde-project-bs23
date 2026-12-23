import { cleanup, configure } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, expect } from 'vitest';
import { signOut } from '../../src/session/session';
import { server } from './fake-api';

configure({ asyncUtilTimeout: 3000 });
// As in index.html, which jsdom does not load.
if ('document' in globalThis) document.documentElement.lang = 'en';

// A call that a test did not prepare fails that test, and never reaches a network.
const unexpected: string[] = [];
beforeAll(() =>
  server.listen({
    onUnhandledFrame: ({ frame, defaults }) => {
      const { request } = frame.data as { request?: Request };
      unexpected.push(`${request?.method} ${request?.url}`);
      defaults.error();
    },
  }),
);
afterEach(() => {
  cleanup();
  server.resetHandlers();
  if ('sessionStorage' in globalThis) {
    signOut();
    sessionStorage.clear();
  }
  expect(unexpected.splice(0)).toEqual([]);
});
afterAll(() => server.close());
