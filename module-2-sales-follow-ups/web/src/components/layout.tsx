import { useEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { signOut } from '../api/client.js';
import type { User } from '../api/types.js';
import { notice } from '../lib/notice.js';
import { useStore } from '../lib/store.js';
import { useWords } from '../words/words.js';
import { Faults } from './faults.js';
import {
  BookIcon,
  ChartIcon,
  CheckIcon,
  LeaveIcon,
  PeopleIcon,
  PersonIcon,
  PhoneIcon,
  ShirtIcon,
} from './icons.js';
import { LanguageSwitch } from './language-switch.js';

const NOTICE_MS = 6000;

const LEADS = { to: '/leads', text: 'leads', Icon: BookIcon } as const;
const ACCOUNT = { to: '/account', text: 'account', Icon: PersonIcon } as const;
const MENUS = {
  SALESPERSON: [{ to: '/', text: 'myCalls', Icon: PhoneIcon }, LEADS, ACCOUNT],
  MANAGER: [
    { to: '/', text: 'team', Icon: ChartIcon },
    { to: '/calls', text: 'allCalls', Icon: PhoneIcon },
    LEADS,
    { to: '/salespeople', text: 'salespeople', Icon: PeopleIcon },
    ACCOUNT,
  ],
} as const;

function Menu({ user }: { user: User }) {
  const { t } = useWords();
  return (
    <nav className="menu" aria-label={t('menu')}>
      {MENUS[user.role].map(({ to, text, Icon }) => (
        <NavLink key={to} to={to} end={to === '/'} data-testid={`menu-${text}`}>
          <Icon /> <span>{t(text)}</span>
        </NavLink>
      ))}
    </nav>
  );
}

/** Says what has just worked, takes the keyboard there, and goes away by itself. */
function Notice({ pathname }: { pathname: string }) {
  const { t } = useWords();
  const shown = useStore(notice);
  const place = useRef<HTMLDivElement>(null);
  const text = shown?.address === pathname ? shown.text : null;
  useEffect(() => {
    if (!shown) return;
    place.current?.focus({ preventScroll: true });
    const timer = setTimeout(() => notice.set(null), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [shown]);
  return (
    <div ref={place} className="notice" role="status" tabIndex={-1} data-testid="layout-notice">
      {text && (
        <p>
          <CheckIcon /> {t(text)}
        </p>
      )}
    </div>
  );
}

/** The frame around every page after sign-in. */
export function Layout({ user }: { user: User }) {
  const { pathname } = useLocation();
  const { t } = useWords();
  return (
    <div className="frame">
      <a className="skip" href="#content">
        {t('skip')}
      </a>
      <header>
        <Link to="/" className="shop">
          <ShirtIcon />
          <span>
            {t('shop')} <small>{t('app')}</small>
          </span>
        </Link>
        <p className="user">
          <strong>{user.name}</strong> <small>{t(user.role)}</small>
        </p>
        <LanguageSwitch />
        <button type="button" data-testid="layout-sign-out" onClick={() => void signOut()}>
          <LeaveIcon /> <span className="sign-out-text">{t('signOut')}</span>
        </button>
      </header>
      <Menu user={user} />
      <main id="content" tabIndex={-1}>
        <Notice pathname={pathname} />
        <Faults key={pathname}>
          <Outlet context={user} />
        </Faults>
      </main>
    </div>
  );
}
