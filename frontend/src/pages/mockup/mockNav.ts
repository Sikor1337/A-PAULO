import type { MockIconName } from './MockIcon';

export interface MockNavItem {
  key: string;
  label: string;
  icon: MockIconName;
  badge?: number;
}

export interface MockNavSection {
  title: string;
  items: MockNavItem[];
}

/** Proposed information architecture (see finding #1). */
export const mockNav: MockNavSection[] = [
  {
    title: 'Ludzie i opieka',
    items: [
      { key: 'beneficiaries', label: 'Podopieczni', icon: 'heart' },
      { key: 'volunteers', label: 'Wolontariusze', icon: 'users' },
      { key: 'groups', label: 'Grupy', icon: 'group' },
      { key: 'bo', label: 'Karty BO', icon: 'card' },
    ],
  },
  {
    title: 'Nabór',
    items: [{ key: 'recruitment', label: 'Rekrutacja', icon: 'userPlus', badge: 2 }],
  },
  {
    title: 'Organizacja',
    items: [
      { key: 'calendar', label: 'Kalendarz', icon: 'calendar' },
      { key: 'departments', label: 'Działy', icon: 'folder' },
      { key: 'tasks', label: 'Zadania', icon: 'tasks', badge: 2 },
    ],
  },
  {
    title: 'Administracja',
    items: [{ key: 'settings', label: 'Ustawienia', icon: 'settings' }],
  },
];

export const mockHome: MockNavItem = { key: 'dashboard', label: 'Pulpit', icon: 'home' };

export const allMockNavItems: MockNavItem[] = [mockHome, ...mockNav.flatMap((section) => section.items)];

export const sectionOf = (key: string) => mockNav.find((section) => section.items.some((item) => item.key === key))?.title;

/** The four most used destinations for the phone bottom bar (finding #11). */
export const mockBottomNav = ['dashboard', 'beneficiaries', 'groups', 'calendar'];

export const mockUserMenu: { label: string; icon: MockIconName; danger?: boolean; divider?: boolean }[] = [
  { label: 'Moje konto', icon: 'user' },
  { label: 'Przewodnik po platformie', icon: 'help' },
  { label: 'Zgłoś błąd', icon: 'bug' },
  { label: 'Ankieta odejścia', icon: 'logout', divider: true },
  { label: 'Wyloguj', icon: 'logout', danger: true },
];
