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
  useRenameVolunteer: () => ({ mutateAsync: vi.fn() }),
  useVolunteers: () => ({ data: volunteers, isLoading: false, save: { mutate: vi.fn(), isPending: false }, remove: { mutate: vi.fn() } }),
}));
vi.mock('@/hooks/useVolunteerPhoto', () => ({
  useVolunteerPhoto: () => ({
    url: null,
    isLoading: false,
    upload: { mutateAsync: vi.fn(), isPending: false },
    remove: { mutateAsync: vi.fn(), isPending: false },
  }),
}));
vi.mock('@/hooks/useGroups', () => ({ useGroupList: () => ({ data: [] }) }));
let mockCanManage = false;
vi.mock('@/hooks/usePermissions', () => ({ useHasPermission: () => ({ hasPermission: mockCanManage }) }));
vi.mock('@/features/audit/HistoryButton', () => ({
  default: () => null,
  HistoryPanel: () => <div>Panel historii</div>,
  HistoryDialog: () => null,
}));
vi.mock('@/features/volunteers/VolunteerFormPanel', () => ({ default: () => <div>Formularz wolontariusza</div> }));

const renderPage = (url = '/volunteers') =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <VolunteersPage />
    </MemoryRouter>,
  );

describe('VolunteersPage', () => {
  it('VolunteersPage filters by status from the Filtry popover', () => {
    renderPage();
    expect(screen.queryByRole('group', { name: 'Status' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Filtry' }));

    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'Nowy' } });
    expect(screen.getAllByText('Nowa Osoba').length).toBeGreaterThan(0);
    expect(screen.queryByText('Stały Wolontariusz')).not.toBeInTheDocument();
    expect(screen.getByText('Status: Nowi')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'Były' } });
    expect(screen.queryByText('Nowa Osoba')).not.toBeInTheDocument();
  });

  it('hides a column chosen in the Kolumny menu', () => {
    renderPage();
    expect(screen.getAllByText('n@x.pl').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'Kolumny' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Email' }));
    expect(screen.queryByText('n@x.pl')).toBeNull();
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
    expect(screen.getByText('Status: Nowi')).toBeInTheDocument();
  });
});
