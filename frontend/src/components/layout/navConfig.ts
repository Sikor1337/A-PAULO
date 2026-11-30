import type { NavIconName } from '@/components/icons/NavIcons';
import type { PermissionCode, UserStatus } from '@/types';

export interface NavItem {
  key: string;
  name: string;
  path: string;
  icon: NavIconName;
  permission?: PermissionCode;
  anyPermissions?: PermissionCode[];
  statuses?: UserStatus[];
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export const NAV_HOME: NavItem = { key: 'dashboard', name: 'Pulpit', path: '/', icon: 'home' };

export const NAV_SECTIONS: NavSection[] = [
  {
    title: 'Ludzie i opieka',
    items: [
      { key: 'beneficiaries', name: 'Podopieczni', path: '/beneficiaries', icon: 'heart', permission: 'CAN_VIEW_BENEFICIARIES' },
      { key: 'volunteers', name: 'Wolontariusze', path: '/volunteers', icon: 'users', permission: 'CAN_VIEW_VOLUNTEERS' },
      { key: 'groups', name: 'Grupy', path: '/groups', icon: 'group', permission: 'CAN_VIEW_PI_GROUPS' },
      { key: 'bo-cards', name: 'Karty BO', path: '/bo-cards', icon: 'card', permission: 'CAN_VIEW_ATTACHMENTS' },
    ],
  },
  {
    title: 'Nabór',
    items: [{ key: 'recruitment', name: 'Rekrutacja', path: '/recruitment', icon: 'userPlus', permission: 'CAN_VIEW_RECRUITMENT' }],
  },
  {
    title: 'Organizacja',
    items: [
      { key: 'calendar', name: 'Kalendarz', path: '/calendar', icon: 'calendar', permission: 'CAN_VIEW_EVENTS' },
      { key: 'departments', name: 'Działy', path: '/departments', icon: 'folder', permission: 'CAN_VIEW_DEPARTMENTS' },
      { key: 'tasks', name: 'Zadania', path: '/tasks', icon: 'tasks', permission: 'CAN_VIEW_TASKS' },
    ],
  },
  {
    title: 'Administracja',
    items: [
      {
        key: 'settings',
        name: 'Ustawienia',
        path: '/settings',
        icon: 'settings',
        anyPermissions: ['CAN_VIEW_USERS', 'CAN_VIEW_SECURITY'],
      },
    ],
  },
];

/** Titles for routes that have no menu entry (reached from the account menu). */
export const PAGE_TITLES: Record<string, string> = {
  '/profile': 'Moje konto',
  '/bug-reports': 'Zgłoś błąd',
  '/departure-survey': 'Ankieta odejścia',
};

export const filterNavItems = (items: NavItem[], permissions: PermissionCode[], status?: UserStatus): NavItem[] =>
  items.filter((item) => {
    if (item.statuses && (!status || !item.statuses.includes(status))) return false;
    if (item.permission && !permissions.includes(item.permission)) return false;
    if (item.anyPermissions && !item.anyPermissions.some((code) => permissions.includes(code))) return false;
    return true;
  });

export const isPathActive = (itemPath: string, pathname: string): boolean => {
  if (itemPath === '/') return pathname === '/' || pathname === '/dashboard';
  return pathname === itemPath || pathname.startsWith(`${itemPath}/`);
};

export interface Breadcrumb {
  section?: string;
  title: string;
}

/** Resolves the top-bar breadcrumb for a pathname. */
export const resolveBreadcrumb = (pathname: string): Breadcrumb => {
  if (isPathActive(NAV_HOME.path, pathname)) return { title: NAV_HOME.name };
  for (const section of NAV_SECTIONS) {
    const item = section.items.find((candidate) => isPathActive(candidate.path, pathname));
    if (item) return { section: section.title, title: item.name };
  }
  const titleKey = Object.keys(PAGE_TITLES).find((path) => isPathActive(path, pathname));
  return { title: titleKey ? PAGE_TITLES[titleKey] : 'A PAULO' };
};
