import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { createMemoryRouter } from 'react-router';
import { expect } from 'vitest';
import { App, routes } from '../../src/App';
import type { User } from '../../src/api/types';
import { signIn } from '../../src/session/session';
import { sessionOf } from './fake-api';

/** Opens the whole app at an address, signed in as `user` or not at all. */
export function open(path: string, user?: User) {
  if (user) signIn(sessionOf(user));
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<App router={router} />);
  return {
    user: userEvent.setup(),
    address: () => router.state.location.pathname + router.state.location.search,
    go: (to: string | number) => router.navigate(to as string),
  };
}

/** Waits for a text anywhere on the page, whatever elements it is split over. */
export const shows = (text: string) =>
  expect.poll(() => document.body.textContent, { timeout: 3000 }).toContain(text);

export const heading = (name: string) => screen.findByRole('heading', { level: 1, name });
export const button = (name: string | RegExp) => screen.getByRole('button', { name });

/** jsdom draws nothing, so contrast is checked in a real browser instead. */
export async function expectAccessible() {
  const { violations } = await axe.run(document, {
    rules: { 'color-contrast': { enabled: false } },
  });
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`)).toEqual([]);
}
