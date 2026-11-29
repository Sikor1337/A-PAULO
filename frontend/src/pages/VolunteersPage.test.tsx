import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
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
vi.mock('@/hooks/usePermissions', () => ({ useHasPermission: () => ({ hasPermission: false }) }));

describe('VolunteersPage', () => {
  it('VolunteersPage offers Nowy in status filter', () => {
    render(<VolunteersPage />);

    const select = screen
      .getAllByRole('combobox')
      .find((item) => within(item).queryByText('Wszystkie statusy')) as HTMLSelectElement;
    expect(Array.from(select.options).map((option) => option.value)).toContain('Nowy');

    fireEvent.change(select, { target: { value: 'Nowy' } });
    expect(screen.getAllByText('Nowa Osoba').length).toBeGreaterThan(0);
    expect(screen.queryByText('Stały Wolontariusz')).not.toBeInTheDocument();

    fireEvent.change(select, { target: { value: 'Były' } });
    expect(screen.queryByText('Nowa Osoba')).not.toBeInTheDocument();
  });
});
