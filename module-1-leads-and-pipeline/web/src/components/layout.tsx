import { useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import type { User } from '../api/types.js';
import { notice } from '../lib/notice.js';
import { signOut } from '../lib/session.js';
import { useStore } from '../lib/store.js';
import { Faults } from './faults.js';
import { CheckIcon, FlowerIcon } from './icons.js';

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
          <FlowerIcon /> Acme Blooms
        </Link>
        <p className="user">
          <strong>{user.name}</strong>
          <span>{user.role === 'OWNER' ? 'Owner' : 'Salesperson'}</span>
        </p>
        <button type="button" data-testid="layout-sign-out" onClick={signOut}>
          Sign out
        </button>
      </header>
      <main id="content" tabIndex={-1}>
        <div role="status" data-testid="layout-notice">
          {shown?.address === pathname && (
            <div className="message notice">
              <CheckIcon /> <p>{shown.text}</p>
            </div>
          )}
        </div>
        <Faults key={pathname}>
          <Outlet context={user} />
        </Faults>
      </main>
    </>
  );
}
