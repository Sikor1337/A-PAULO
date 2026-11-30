import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import VolunteersPage from './VolunteersPage';

const volunteers = [
  { id: 1, full_name: 'Nowa Osoba', email: 'n@x.pl', phone: '1', status: 'Nowy', readiness: 'BRAK', functions: [], assigned_beneficiaries: [], assigned_groups: '', led_group: null },
  { id: 2, full_name: 'Stały Wolontariusz', email: 's@x.pl', phone: '2', status: 'Aktywny', readiness: 'BRAK', functions: [], assigned_beneficiaries: [], assigned_groups: '', led_group: null },
];

vi.mock('@/components/layout/PageShell', () => ({ default: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
vi.mock('@/hooks/useVolunteers', () => ({
  useVolunteers: () => ({ data: volunteers, isLoading: false, save: { mutate: vi.fn(), isPending: false }, remove: { mutate: vi.fn() } }),
}));
vi.mock('@/hooks/useGroups', () => ({ useGroupList: () => ({ data: [] }) }));
let mockCanManage = false;
vi.mock('@/hooks/usePermissions', () => ({ useHasPermission: () => ({ hasPermission: mockCanManage }) }));
vi.mock('@/features/audit/HistoryButton', () => ({
  default: () => null,
  HistoryPanel: () => <div>Panel historii</div>,
  HistoryDialog: () => null,
}));
vi.mock('@/features/volunteers/VolunteerFormModal', () => ({ default: () => <div>Formularz wolontariusza</div> }));

const renderPage = (url = '/volunteers') =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <VolunteersPage />
    </MemoryRouter>,
  );

describe('VolunteersPage', () => {
  it('VolunteersPage filters by status with quick filters', () => {
    renderPage();
    const group = screen.getByRole('group', { name: 'Status' });

    fireEvent.click(within(group).getByRole('button', { name: 'Nowi' }));
    expect(screen.getAllByText('Nowa Osoba').length).toBeGreaterThan(0);
    expect(screen.queryByText('Stały Wolontariusz')).not.toBeInTheDocument();

    fireEvent.click(within(group).getByRole('button', { name: 'Byli' }));
    expect(screen.queryByText('Nowa Osoba')).not.toBeInTheDocument();
  });

  it('test_volunteers_page_header_has_no_emoji_or_uppercase', () => {
    mockCanManage = false;
    renderPage();
    const h1 = screen.getByRole('heading', { level: 1, name: 'Wolontariusze' });
    expect(h1.className).not.toContain('uppercase');
    expect(screen.queryByRole('button', { name: '+ Dodaj' })).toBeNull();
  });

  it('test_volunteers_row_click_opens_drawer_with_tabs', () => {
    mockCanManage = true;
    renderPage();
    fireEvent.click(within(screen.getByRole('table')).getByText('Nowa Osoba'));
    const drawer = screen.getByRole('dialog', { name: 'Nowa Osoba' });
    expect(within(drawer).getByRole('tab', { name: 'Historia' })).toBeInTheDocument();
    fireEvent.click(within(drawer).getByRole('button', { name: 'Edytuj' }));
    expect(screen.getByText('Formularz wolontariusza')).toBeInTheDocument();
    mockCanManage = false;
  });

  it('hides the edit action without manage permission', () => {
    mockCanManage = false;
    renderPage();
    fireEvent.click(within(screen.getByRole('table')).getByText('Nowa Osoba'));
    expect(screen.queryByRole('button', { name: 'Edytuj' })).toBeNull();
  });

  it('test_volunteers_filters_restore_from_url', () => {
    renderPage('/volunteers?status=Nowy');
    expect(within(screen.getByRole('table')).queryByText('Stały Wolontariusz')).toBeNull();
    expect(within(screen.getByRole('group', { name: 'Status' })).getByRole('button', { name: 'Nowi' })).toHaveAttribute('aria-pressed', 'true');
  });
});
