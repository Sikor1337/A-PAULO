import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render as rtlRender, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import GroupsPage from './GroupsPage';
import type { GroupDetail } from '@/types';

const render = (ui: React.ReactElement) =>
  rtlRender(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );

const saveMutate = vi.fn();
let detail: GroupDetail;
let groupListColor: string | null = null;
let extraGroups: { id: number; name: string; color: string | null }[] = [];
let confirmResult = true;
const setSelectedSpy = vi.fn();

const makeDetail = (overrides: Partial<GroupDetail['beneficiaries'][number]>[] = []): GroupDetail =>
  ({
    id: 1,
    name: 'Grupa A',
    leader: null,
    leader_name: null,
    color: null,
    beneficiary_count: 0,
    volunteer_count: 0,
    beneficiaries: [
      {
        id: 10,
        full_name: 'Jan Nowak',
        current_info: 'Info Jana',
        volunteers: [{ id: 5, assignment_id: 1, full_name: 'Anna Wolontariusz', is_main: true, volunteer_info: 'Info Anny' }],
        ...overrides[0],
      },
      {
        id: 11,
        full_name: 'Ewa Kot',
        current_info: 'Info Ewy',
        volunteers: [{ id: 5, assignment_id: 2, full_name: 'Anna Wolontariusz', is_main: false, volunteer_info: '' }],
        ...overrides[1],
      },
    ],
  }) as unknown as GroupDetail;

vi.mock('@/components/layout/PageShell', () => ({ default: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
vi.mock('@/hooks/useGroups', () => ({
  useGroups: () => ({
    groups: [{ id: 1, name: 'Grupa A', color: groupListColor }, ...extraGroups],
    saveGroup: { mutate: saveMutate, isPending: false },
    deleteGroup: { mutate: vi.fn(), isPending: false },
  }),
  useGroupDetail: () => ({ data: detail }),
}));
vi.mock('@/hooks/useVolunteers', () => ({
  useVolunteers: () => ({ data: [{ id: 5, full_name: 'Anna Wolontariusz' }], save: { mutate: vi.fn(), isPending: false } }),
}));
vi.mock('@/hooks/useVolunteerPhoto', () => ({
  useVolunteerPhoto: () => ({
    url: null,
    isLoading: false,
    upload: { mutateAsync: vi.fn(), isPending: false },
    remove: { mutateAsync: vi.fn(), isPending: false },
  }),
}));
vi.mock('@/hooks/useBeneficiaries', () => ({
  useBeneficiaries: () => ({
    save: { mutate: vi.fn(), isPending: false },
    data: [
      { id: 10, full_name: 'Jan Nowak', bo_enrolled: false, group: 1, current_info: 'Info Jana' },
      { id: 11, full_name: 'Ewa Kot', bo_enrolled: false, group: 1, current_info: 'Info Ewy' },
    ],
  }),
}));
vi.mock('@/hooks/usePermissions', () => ({ useHasPermission: () => ({ hasPermission: true }) }));
vi.mock('@/hooks/useUnsavedChanges', () => ({ useUnsavedChanges: () => async () => confirmResult }));
vi.mock('@/hooks/useAttachments', () => ({
  useBOCardAttachments: () => ({ data: [], isFetching: false }),
  useBOCardAttachmentActions: () => ({
    uploadBOCard: { mutate: vi.fn(), isPending: false },
    updateAttachment: { mutate: vi.fn(), isPending: false },
    deleteAttachment: { mutate: vi.fn(), isPending: false },
  }),
}));

const EXPECTED_HEADERS = ['Podopieczny', 'Bieżące informacje', 'Wolontariusz', 'Informacje o wolontariuszu'];

const openEdit = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Więcej o grupie' }));
  fireEvent.click(screen.getByRole('menuitem', { name: 'Edytuj grupę' }));
};

const headers = () =>
  within(screen.getAllByRole('table')[0])
    .getAllByRole('columnheader')
    .map((node) => node.textContent ?? '')
    .filter(Boolean);

describe('GroupsPage', () => {
  beforeEach(() => {
    saveMutate.mockClear();
    detail = makeDetail();
    groupListColor = null;
    extraGroups = [];
    confirmResult = true;
    setSelectedSpy.mockClear();
  });

  it('GroupsPage shows the group colour in the list and header bar', () => {
    groupListColor = '#1d4ed8';
    detail = { ...makeDetail(), color: '#1d4ed8' };
    render(<GroupsPage />);

    const item = within(screen.getByRole('navigation', { name: 'Lista grup' })).getByRole('button', { name: /Grupa A/ });
    expect(within(item).getByTestId('group-color')).toHaveStyle({ backgroundColor: '#1d4ed8' });
    expect(screen.getByTestId('group-color-bar')).toHaveStyle({ backgroundColor: '#1d4ed8' });
  });

  it('GroupsPage marks a group without colour', () => {
    render(<GroupsPage />);

    expect(screen.queryByTestId('group-color')).not.toBeInTheDocument();
    expect(screen.getAllByTestId('group-color-none').length).toBeGreaterThan(0);
  });

  it('test_groups_page_header_has_no_emoji_or_uppercase', () => {
    render(<GroupsPage />);
    const h1 = screen.getByRole('heading', { level: 1, name: 'Grupy' });
    expect(h1.className).not.toContain('uppercase');
  });

  it('test_groups_master_detail_selects_group_from_list', async () => {
    extraGroups = [{ id: 2, name: 'Grupa B', color: null }];
    render(<GroupsPage />);
    const list = screen.getByRole('navigation', { name: 'Lista grup' });
    expect(within(list).getByRole('button', { name: /Grupa A/ })).toHaveAttribute('aria-current', 'true');
    expect(within(list).getByRole('button', { name: /Grupa B/ })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('tab', { name: /Przypisania/ })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Karty BO' })).toBeInTheDocument();
    expect(headers()).toEqual(EXPECTED_HEADERS);
    fireEvent.click(within(list).getByRole('button', { name: /Grupa B/ }));
    await waitFor(() =>
      expect(within(list).getByRole('button', { name: /Grupa B/ })).toHaveAttribute('aria-current', 'true'),
    );
  });

  it('test_group_list_dirty_switch_asks_confirm_discard', async () => {
    extraGroups = [{ id: 2, name: 'Grupa B', color: null }];
    render(<GroupsPage />);
    openEdit();
    const list = screen.getByRole('navigation', { name: 'Lista grup' });

    confirmResult = false;
    fireEvent.click(within(list).getByRole('button', { name: /Grupa B/ }));
    await Promise.resolve();
    expect(within(list).getByRole('button', { name: /Grupa A/ })).toHaveAttribute('aria-current', 'true');

    confirmResult = true;
    fireEvent.click(within(list).getByRole('button', { name: /Grupa B/ }));
    await screen.findByRole('button', { name: 'Więcej o grupie' });
    expect(within(list).getByRole('button', { name: /Grupa B/ })).toHaveAttribute('aria-current', 'true');
  });

  it('GroupsPage renders group table headers in required order', () => {
    render(<GroupsPage />);
    expect(headers()).toEqual(EXPECTED_HEADERS);

    openEdit();
    expect(headers()).toEqual(EXPECTED_HEADERS);
  });

  it('GroupsPage lists BO card rows for beneficiaries without BO flag', () => {
    render(<GroupsPage />);

    fireEvent.click(screen.getByRole('tab', { name: 'Karty BO' }));

    const table = screen.getAllByRole('table')[0];
    expect(within(table).getByText('Jan Nowak')).toBeInTheDocument();
    expect(within(table).getAllByText('Anna Wolontariusz').length).toBeGreaterThan(0);
  });

  it('GroupsPage sends current_info only for changed rows', () => {
    render(<GroupsPage />);
    openEdit();

    fireEvent.change(screen.getByLabelText('Bieżące informacje 10'), { target: { value: 'Nowa informacja' } });
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz Konfigurację' }));

    expect(saveMutate).toHaveBeenCalledTimes(1);
    const payload = saveMutate.mock.calls[0][0].data;
    const first = payload.assignments.find((row: { beneficiary: number }) => row.beneficiary === 10);
    const second = payload.assignments.find((row: { beneficiary: number }) => row.beneficiary === 11);
    expect(first.current_info).toBe('Nowa informacja');
    expect(second).not.toHaveProperty('current_info');
    expect(first.volunteers[0]).toEqual({ id: 5, volunteer_info: 'Info Anny' });
  });

  it('GroupsPage disables current_info field when response has null', () => {
    detail = makeDetail([{ current_info: null }]);
    render(<GroupsPage />);
    openEdit();

    expect(screen.getByLabelText('Bieżące informacje 10')).toBeDisabled();
    expect(screen.getByLabelText('Bieżące informacje 11')).not.toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Zapisz Konfigurację' }));
    const payload = saveMutate.mock.calls[0][0].data;
    expect(payload.assignments.every((row: object) => !('current_info' in row))).toBe(true);
  });

  it('test_groups_bo_tab_links_to_bo_cards_with_group_id', () => {
    render(<GroupsPage />);
    fireEvent.click(screen.getByRole('tab', { name: 'Karty BO' }));
    expect(screen.getByRole('link', { name: 'Otwórz archiwum kart BO tej grupy' })).toHaveAttribute('href', '/bo-cards?group=1');
  });

  it('shows the group list again on phones after "Wszystkie grupy"', async () => {
    render(<GroupsPage />);
    const list = screen.getByRole('navigation', { name: 'Lista grup' });
    expect(list.className).toContain('hidden lg:block');
    fireEvent.click(screen.getByRole('button', { name: 'Wszystkie grupy' }));
    await waitFor(() => expect(screen.getByRole('navigation', { name: 'Lista grup' }).className).not.toContain('hidden lg:block'));
  });

  it('returns to the group on phones when the current group is picked again or a new one is started', async () => {
    render(<GroupsPage />);
    fireEvent.click(screen.getByRole('button', { name: 'Wszystkie grupy' }));
    const list = screen.getByRole('navigation', { name: 'Lista grup' });
    fireEvent.click(within(list).getByRole('button', { name: /Grupa A/ }));
    await waitFor(() => expect(screen.getByRole('navigation', { name: 'Lista grup' }).className).toContain('hidden lg:block'));

    fireEvent.click(screen.getByRole('button', { name: 'Wszystkie grupy' }));
    fireEvent.click(screen.getByRole('button', { name: /Dodaj nową grupę/ }));
    expect(screen.getByRole('heading', { level: 2, name: 'Nowa grupa' }).closest('form')?.className).not.toContain('hidden lg:flex');
  });
});
