import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render as rtlRender, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import GroupsPage from './GroupsPage';
import type { GroupDetail } from '@/types';

const render = (ui: React.ReactElement) =>
  rtlRender(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);

const saveMutate = vi.fn();
let detail: GroupDetail;
let groupListColor: string | null = null;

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
    groups: [{ id: 1, name: 'Grupa A', color: groupListColor }],
    saveGroup: { mutate: saveMutate, isPending: false },
    deleteGroup: { mutate: vi.fn(), isPending: false },
  }),
  useGroupDetail: () => ({ data: detail }),
}));
vi.mock('@/hooks/useVolunteers', () => ({
  useVolunteerList: () => ({ data: [{ id: 5, full_name: 'Anna Wolontariusz' }] }),
}));
vi.mock('@/hooks/useBeneficiaries', () => ({
  useBeneficiaryList: () => ({
    data: [
      { id: 10, full_name: 'Jan Nowak', bo_enrolled: false, group: 1, current_info: 'Info Jana' },
      { id: 11, full_name: 'Ewa Kot', bo_enrolled: false, group: 1, current_info: 'Info Ewy' },
    ],
  }),
}));
vi.mock('@/hooks/usePermissions', () => ({ useHasPermission: () => ({ hasPermission: true }) }));
vi.mock('@/hooks/useUnsavedChanges', () => ({ useUnsavedChanges: () => async () => true }));
vi.mock('@/hooks/useAttachments', () => ({
  useBOCardAttachments: () => ({ data: [], isFetching: false }),
  useBOCardAttachmentActions: () => ({
    uploadBOCard: { mutate: vi.fn(), isPending: false },
    updateAttachment: { mutate: vi.fn(), isPending: false },
    deleteAttachment: { mutate: vi.fn(), isPending: false },
  }),
}));

const EXPECTED_HEADERS = ['Podopieczny', 'Bieżące informacje', 'Wolontariusz', 'Informacje o wolontariuszu'];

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
  });

  it('GroupsPage shows the group colour in the dropdown and header bar', () => {
    groupListColor = '#1d4ed8';
    detail = { ...makeDetail(), color: '#1d4ed8' };
    render(<GroupsPage />);

    expect(within(screen.getByRole('button', { expanded: false })).getByTestId('group-color')).toHaveStyle({ backgroundColor: '#1d4ed8' });
    expect(screen.getByTestId('group-color-bar')).toHaveStyle({ backgroundColor: '#1d4ed8' });

    fireEvent.click(screen.getByRole('button', { expanded: false }));
    expect(within(screen.getByRole('option')).getByTestId('group-color')).toBeInTheDocument();
  });

  it('GroupsPage marks a group without colour', () => {
    render(<GroupsPage />);

    expect(screen.queryByTestId('group-color')).not.toBeInTheDocument();
    expect(screen.getByTestId('group-color-none')).toBeInTheDocument();
  });

  it('GroupsPage renders group table headers in required order', () => {
    render(<GroupsPage />);
    expect(headers()).toEqual(EXPECTED_HEADERS);

    fireEvent.click(screen.getByRole('button', { name: /Edytuj/ }));
    expect(headers()).toEqual(EXPECTED_HEADERS);
  });

  it('GroupsPage lists BO card rows for beneficiaries without BO flag', () => {
    render(<GroupsPage />);

    fireEvent.click(screen.getByRole('button', { name: /Karty BO/ }));

    const table = screen.getAllByRole('table')[0];
    expect(within(table).getByText('Jan Nowak')).toBeInTheDocument();
    expect(within(table).getAllByText('Anna Wolontariusz').length).toBeGreaterThan(0);
  });

  it('GroupsPage sends current_info only for changed rows', () => {
    render(<GroupsPage />);
    fireEvent.click(screen.getByRole('button', { name: /Edytuj/ }));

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
    fireEvent.click(screen.getByRole('button', { name: /Edytuj/ }));

    expect(screen.getByLabelText('Bieżące informacje 10')).toBeDisabled();
    expect(screen.getByLabelText('Bieżące informacje 11')).not.toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Zapisz Konfigurację' }));
    const payload = saveMutate.mock.calls[0][0].data;
    expect(payload.assignments.every((row: object) => !('current_info' in row))).toBe(true);
  });
});
