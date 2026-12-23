import { cleanup, configure } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, expect, vi } from 'vitest';
import { notice } from '../src/lib/notice.js';
import { endSession } from '../src/lib/session.js';
import { setLanguage } from '../src/words/words.js';

// A page may take longer than the usual second on a busy computer.
configure({ asyncUtilTimeout: 5000 });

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
});

afterEach(() => {
  cleanup();
  endSession();
  notice.set(null);
  setLanguage('en');
  localStorage.clear();
  window.history.replaceState(null, '', '/');
  expect(console.error).not.toHaveBeenCalled();
  vi.restoreAllMocks();
});
