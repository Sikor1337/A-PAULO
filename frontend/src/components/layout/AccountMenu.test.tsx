import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AccountMenu from './AccountMenu';
import { useMyPermissions } from '@/hooks/usePermissions';
import { useAuthStore } from '@/stores/authStore';
import type { PermissionCode } from '@/types';

vi.mock('@/hooks/usePermissions', () => ({ useMyPermissions: vi.fn() }));
vi.mock('@/features/guide/GuideModal', () => ({ default: () => <div>Przewodnik okno</div> }));

const setPermissions = (permissions: PermissionCode[]) =>
  vi.mocked(useMyPermissions).mockReturnValue({ data: { permissions } } as unknown as ReturnType<typeof useMyPermissions>);

const renderMenu = () =>
  render(
    <MemoryRouter>
      <AccountMenu />
    </MemoryRouter>,
  );

describe('AccountMenu', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({ user: { first_name: 'Jan', last_name: 'Kowalski', email: 'j@x.pl' } } as never);
  });

  it('test_account_menu_closes_on_escape_and_outside_click', () => {
    setPermissions([]);
    renderMenu();
    const trigger = screen.getByRole('button', { name: /Jan Kowalski/ });
    fireEvent.click(trigger);
    expect(screen.getByRole('menu')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
    expect(trigger).toHaveFocus();

    fireEvent.click(trigger);
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('menu')).toBeNull();

    fireEvent.click(trigger);
    fireEvent.click(trigger);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('test_account_menu_filters_items_by_permission', () => {
    setPermissions([]);
    const { unmount } = renderMenu();
    fireEvent.click(screen.getByRole('button', { name: /Jan Kowalski/ }));
    expect(screen.queryByRole('menuitem', { name: 'Zgłoś błąd' })).toBeNull();
    expect(screen.queryByRole('menuitem', { name: 'Ankieta odejścia' })).toBeNull();
    for (const name of ['Moje konto', 'Przewodnik', 'Wyloguj']) {
      expect(screen.getByRole('menuitem', { name })).toBeInTheDocument();
    }
    unmount();

    setPermissions(['CAN_SUBMIT_BUG_REPORTS', 'CAN_SUBMIT_DEPARTURE_SURVEY']);
    renderMenu();
    fireEvent.click(screen.getByRole('button', { name: /Jan Kowalski/ }));
    expect(screen.getByRole('menuitem', { name: 'Zgłoś błąd' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Ankieta odejścia' })).toBeInTheDocument();
  });

  it('opens the guide', () => {
    setPermissions([]);
    renderMenu();
    fireEvent.click(screen.getByRole('button', { name: /Jan Kowalski/ }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Przewodnik' }));
    expect(screen.getByText('Przewodnik okno')).toBeInTheDocument();
  });

  it('test_account_menu_logout_uses_auth_store', () => {
    setPermissions([]);
    const logout = vi.fn();
    useAuthStore.setState({ logout } as never);
    renderMenu();
    fireEvent.click(screen.getByRole('button', { name: /Jan Kowalski/ }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Wyloguj' }));
    expect(logout).toHaveBeenCalledTimes(1);
  });
});
