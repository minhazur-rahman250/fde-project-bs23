import { useCallback, useState } from 'react';
import { Navigate, NavLink, Outlet, useLocation } from 'react-router';
import { ROLE_WORDS } from '../format/words';
import { MessagePage } from '../pages/MessagePage';
import { mayOpen, PAGES } from '../session/pages';
import { signOut, useSessionState } from '../session/session';
import styles from './Layout.module.css';
import { AnnounceContext, type Announce } from './notice';
import { Button } from './parts';

export interface SignInState {
  /** The page to open after signing in. */
  from?: string;
}

/** Everything around a page. Without a session it opens Sign in instead (WEB-1). */
export function Layout() {
  const { session, ended } = useSessionState();
  const { pathname, search } = useLocation();
  const [notice, setNotice] = useState({ text: '', path: '' });
  const [openPath, setOpenPath] = useState(pathname);

  const announce = useCallback<Announce>(
    (text, path = pathname) => setNotice({ text, path }),
    [pathname],
  );
  // A notice leaves with its page.
  if (openPath !== pathname) {
    setOpenPath(pathname);
    if (notice.path !== pathname) setNotice({ text: '', path: '' });
  }

  if (!session) {
    const state: SignInState = ended === 'signed out' ? {} : { from: pathname + search };
    return <Navigate to="/sign-in" replace state={state} />;
  }

  const { name, role } = session.user;
  const shown = notice.path === pathname ? notice.text : '';
  return (
    <AnnounceContext value={announce}>
      <a href="#content" className={styles.skip}>
        Skip to content
      </a>
      <header className={styles.header}>
        <div className={styles.top}>
          <p className={styles.brand}>Acme Leave</p>
          <p className={styles.person}>
            {name}, {ROLE_WORDS[role]}
          </p>
          <Button onClick={signOut}>Sign out</Button>
        </div>
        <nav aria-label="Main" className={styles.nav}>
          {PAGES.filter((page) => page.label && page.roles.includes(role)).map((page) => (
            <NavLink key={page.path} to={page.path}>
              {page.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main id="content" tabIndex={-1} className={styles.main}>
        <p role="status" className={shown ? styles.notice : undefined}>
          {shown}
        </p>
        {mayOpen(role, pathname) ? (
          <Outlet />
        ) : (
          <MessagePage title="You are not allowed to see this page." />
        )}
      </main>
    </AnnounceContext>
  );
}
