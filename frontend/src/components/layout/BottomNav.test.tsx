import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import BottomNav from './BottomNav';
import { useMyPermissions } from '@/hooks/usePermissions';
import type { PermissionCode } from '@/types';

vi.mock('@/hooks/usePermissions', () => ({ useMyPermissions: vi.fn() }));

const setPermissions = (permissions: PermissionCode[]) =>
  vi.mocked(useMyPermissions).mockReturnValue({ data: { permissions } } as unknown as ReturnType<typeof useMyPermissions>);

const renderNav = (onMore = vi.fn(), path = '/groups') => {
  render(
    <MemoryRouter initialEntries={[path]}>
      <BottomNav onMore={onMore} />
    </MemoryRouter>,
  );
  return onMore;
};

describe('BottomNav', () => {
  it('test_bottom_nav_hides_items_without_permission_and_dashboard', () => {
    setPermissions(['CAN_VIEW_BENEFICIARIES']);
    renderNav();
    expect(screen.getByRole('link', { name: 'Podopieczni' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Więcej' })).toBeInTheDocument();
    for (const name of ['Pulpit', 'Grupy', 'Kalendarz']) {
      expect(screen.queryByRole('link', { name })).toBeNull();
    }
  });

  it('shows four destinations with full permissions and marks the active one', () => {
    setPermissions(['CAN_VIEW_VOLUNTEERS', 'CAN_VIEW_BENEFICIARIES', 'CAN_VIEW_PI_GROUPS', 'CAN_VIEW_EVENTS']);
    renderNav();
    expect(screen.getAllByRole('link')).toHaveLength(4);
    expect(screen.getByRole('link', { name: 'Wolontariusze' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Grupy' })).toHaveAttribute('aria-current', 'page');
  });

  it('test_bottom_nav_more_opens_full_menu', () => {
    setPermissions([]);
    const onMore = renderNav();
    fireEvent.click(screen.getByRole('button', { name: 'Więcej' }));
    expect(onMore).toHaveBeenCalledTimes(1);
  });

  it('test_bottom_nav_touch_targets', () => {
    setPermissions(['CAN_VIEW_BENEFICIARIES']);
    renderNav();
    expect(screen.getByRole('navigation', { name: 'Menu dolne' }).className).toContain('lg:hidden');
    for (const item of [screen.getByRole('link', { name: 'Podopieczni' }), screen.getByRole('button', { name: 'Więcej' })]) {
      expect(item.className).toContain('min-h-11');
    }
  });
});
