import type { Role } from '../api/types';

const EVERYONE: Role[] = ['employee', 'line_manager', 'hr_officer'];
const APPLICANTS: Role[] = ['employee', 'line_manager'];
const DECIDERS: Role[] = ['line_manager', 'hr_officer'];
const HR: Role[] = ['hr_officer'];

interface PageRule {
  path: string;
  roles: Role[];
  /** The link in the navigation; a page without one is reached from another page. */
  label?: string;
}

/** Who sees which page (functional design 2a). The API still checks every call. */
export const PAGES: PageRule[] = [
  { path: '/approvals', roles: DECIDERS, label: 'Approvals' },
  { path: '/apply', roles: APPLICANTS, label: 'Apply' },
  { path: '/my-requests', roles: APPLICANTS, label: 'My requests' },
  { path: '/my-balances', roles: APPLICANTS, label: 'My balances' },
  { path: '/all-requests', roles: HR, label: 'All requests' },
  { path: '/employees', roles: HR, label: 'Employees' },
  { path: '/teams', roles: HR, label: 'Teams' },
  { path: '/leave-types', roles: HR, label: 'Leave types' },
  { path: '/requests', roles: EVERYONE },
];

export const firstPage = (role: Role): string =>
  role === 'employee' ? '/my-requests' : '/approvals';

const ruleFor = (path: string) =>
  PAGES.find((page) => path === page.path || path.startsWith(`${page.path}/`));

/** An address no rule names is open, so it can say "Page not found." */
export const mayOpen = (role: Role, path: string): boolean =>
  ruleFor(path)?.roles.includes(role) ?? true;
