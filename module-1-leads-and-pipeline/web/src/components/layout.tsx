import { Component, useEffect, type ReactNode } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import type { User } from '../api/types.js';
import { notice } from '../lib/notice.js';
import { signOut } from '../lib/session.js';
import { useStore } from '../lib/store.js';

/** The frame around every page after sign-in. */
export function Layout({ user }: { user: User }) {
  const { pathname } = useLocation();
  const shown = useStore(notice);
  useEffect(() => {
    if (notice.get()?.address !== pathname) notice.set(null);
  }, [pathname]);
  return (
    <>
      <a className="skip" href="#content">
        Skip to the content
      </a>
      <header>
        <Link to="/" className="shop">
          Acme Blooms
        </Link>
        <span className="user">{user.name}</span>
        <button type="button" data-testid="layout-sign-out" onClick={signOut}>
          Sign out
        </button>
      </header>
      <main id="content" tabIndex={-1}>
        <div role="status" data-testid="layout-notice">
          {shown?.address === pathname && <p className="message notice">{shown.text}</p>}
        </div>
        <Faults key={pathname}>
          <Outlet context={user} />
        </Faults>
      </main>
    </>
  );
}

/** Shows a way back instead of a blank page when a page has a fault. */
export class Faults extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="message error" role="alert">
        <p>Something went wrong on this page.</p>
        <a href="/">Go to the leads</a>
      </div>
    );
  }
}
