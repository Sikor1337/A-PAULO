import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Sidebar from './Sidebar';
import { useMyPermissions } from '@/hooks/usePermissions';
import type { PermissionCode } from '@/types';

vi.mock('@/hooks/usePermissions', () => ({ useMyPermissions: vi.fn() }));

const ALL: PermissionCode[] = [
  'CAN_VIEW_BENEFICIARIES',
  'CAN_VIEW_VOLUNTEERS',
  'CAN_VIEW_PI_GROUPS',
  'CAN_VIEW_ATTACHMENTS',
  'CAN_VIEW_RECRUITMENT',
  'CAN_VIEW_EVENTS',
  'CAN_VIEW_DEPARTMENTS',
  'CAN_VIEW_USERS',
  'CAN_SUBMIT_BUG_REPORTS',
  'CAN_SUBMIT_DEPARTURE_SURVEY',
];

const setPermissions = (permissions: PermissionCode[]) =>
  vi.mocked(useMyPermissions).mockReturnValue({ data: { permissions } } as unknown as ReturnType<typeof useMyPermissions>);

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Sidebar />
    </MemoryRouter>,
  );

describe('Sidebar', () => {
  beforeEach(() => vi.clearAllMocks());

  it('test_sidebar_renders_four_sections_with_nav_links', () => {
    setPermissions(ALL);
    const { container } = renderAt('/groups');
    for (const title of ['Ludzie i opieka', 'Nabór', 'Organizacja', 'Administracja']) {
      expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
    }
    expect(screen.getByRole('link', { name: 'Pulpit' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Grupy' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Podopieczni' })).not.toHaveAttribute('aria-current');
    expect(container.querySelectorAll('a svg').length).toBeGreaterThanOrEqual(9);
  });

  it('marks Rekrutacja active on nested routes', () => {
    setPermissions(ALL);
    renderAt('/recruitment/onboarding');
    expect(screen.getByRole('link', { name: 'Rekrutacja' })).toHaveAttribute('aria-current', 'page');
  });

  it('test_sidebar_hides_items_without_permission', () => {
    setPermissions(['CAN_VIEW_BENEFICIARIES']);
    renderAt('/');
    expect(screen.getByRole('link', { name: 'Pulpit' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Podopieczni' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Grupy' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Nabór' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Administracja' })).toBeNull();
  });

  it('shows Ustawienia for any of its permissions', () => {
    setPermissions(['CAN_VIEW_SECURITY']);
    renderAt('/');
    expect(screen.getByRole('link', { name: 'Ustawienia' })).toBeInTheDocument();
  });

  it('test_sidebar_single_calendar_item_and_no_personal_items', () => {
    setPermissions(ALL);
    renderAt('/');
    expect(screen.getAllByRole('link', { name: 'Kalendarz' })).toHaveLength(1);
    for (const name of ['Kalendarz PAP', 'Wydarzenia', 'Zgłoś błąd', 'Ankieta odejścia', 'Moje konto']) {
      expect(screen.queryByRole('link', { name })).toBeNull();
    }
  });

  it('hides Kalendarz without CAN_VIEW_EVENTS', () => {
    setPermissions(['CAN_VIEW_VOLUNTEERS']);
    renderAt('/');
    expect(screen.queryByRole('link', { name: 'Kalendarz' })).toBeNull();
  });

  it('has no Zadania entry even with task permissions', () => {
    setPermissions([...ALL, 'CAN_VIEW_TASKS', 'CAN_MANAGE_TASKS']);
    renderAt('/');
    expect(screen.queryByRole('link', { name: 'Zadania' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Działy' })).toBeInTheDocument();
  });
});
