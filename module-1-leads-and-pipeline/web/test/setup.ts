import { cleanup } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, expect, vi } from 'vitest';
import { notice } from '../src/lib/notice.js';
import { signOut } from '../src/lib/session.js';

/** Set by a test that needs a phone-sized screen; read again whenever it is asked for. */
export const screenSize = { isWide: true };

vi.stubGlobal('matchMedia', () => ({
  get matches() {
    return screenSize.isWide;
  },
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
}));

// jsdom shows no real dialogs; the browser tests check the keyboard inside them.
HTMLDialogElement.prototype.showModal = function () {
  this.open = true;
};
HTMLDialogElement.prototype.close = function () {
  this.open = false;
};

// Compiling the pages takes longer than a test waits, so it happens before the first one.
beforeAll(async () => {
  await import('../src/signed-in-pages.js');
}, 30_000);

beforeEach(() => {
  vi.spyOn(console, 'error');
  screenSize.isWide = true;
});

afterEach(() => {
  cleanup();
  signOut();
  notice.set(null);
  window.history.replaceState(null, '', '/');
  expect(console.error).not.toHaveBeenCalled();
  vi.restoreAllMocks();
});
