import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import DepartmentsPage from './DepartmentsPage';
import { useDepartmentInventory } from '@/hooks/useDepartments';
import { useTaskList } from '@/hooks/useTasks';

let permissions: string[] = [];
let detailTools: string[] = [];
let detailIcon = 'hammer';

const list = [
  { id: 1, name: 'Remonty', icon: 'hammer', description: '', is_archived: false, member_count: 0, tools: [] },
  { id: 2, name: 'Media', icon: '', description: '', is_archived: false, member_count: 0, tools: [] },
];

vi.mock('@/hooks/usePermissions', () => ({
  useMyPermissions: () => ({ data: { permissions }, isLoading: false, isError: false }),
  useHasPermission: (code: string) => ({ hasPermission: permissions.includes(code) }),
}));
vi.mock('@/hooks/useDepartments', () => ({
  useDepartmentTools: () => ({
    data: [
      { key: 'tasks', label: 'Zadania' },
      { key: 'inventory', label: 'Magazyn' },
    ],
  }),
  useDepartmentList: () => ({ data: list, isLoading: false }),
  useDepartmentDetail: (id: number | null) => ({
    data:
      id === null
        ? undefined
        : { ...list[0], id, name: id === 1 ? 'Remonty' : 'Media', icon: detailIcon, members: [], tools: detailTools },
    isLoading: false,
    isError: false,
  }),
  useDepartmentInventory: vi.fn(() => ({ data: [], isLoading: false, isError: false })),
  useDepartmentInventoryActions: () => ({ save: { mutate: vi.fn() }, remove: { mutate: vi.fn() } }),
  useDepartmentActions: () => ({
    save: { mutate: vi.fn(), isPending: false },
    addMember: { mutate: vi.fn(), isPending: false },
    removeMember: { mutate: vi.fn(), isPending: false },
    join: { mutate: vi.fn(), isPending: false },
    approveMember: { mutate: vi.fn(), isPending: false },
    leave: { mutate: vi.fn(), isPending: false },
  }),
}));
vi.mock('@/hooks/useTasks', () => ({
  useTaskList: vi.fn(() => ({ data: [], isLoading: false, isError: false })),
  useTaskActions: () => ({
    save: { mutate: vi.fn(), isPending: false },
    remove: { mutate: vi.fn(), isPending: false },
    addItem: { mutate: vi.fn(), isPending: false },
    updateItem: { mutate: vi.fn(), isPending: false },
    removeItem: { mutate: vi.fn(), isPending: false },
  }),
}));
vi.mock('@/hooks/useVolunteers', () => ({ useVolunteerList: () => ({ data: [] }) }));
vi.mock('@/stores/authStore', () => ({
  useAuthStore: (selector: (state: { user: null }) => unknown) => selector({ user: null }),
}));

const page = () => (
  <QueryClientProvider client={new QueryClient()}>
    <MemoryRouter>
      <DepartmentsPage />
    </MemoryRouter>
  </QueryClientProvider>
);

describe('DepartmentsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    permissions = ['CAN_VIEW_DEPARTMENTS', 'CAN_VIEW_TASKS'];
    detailTools = [];
    detailIcon = 'hammer';
  });

  it('shows only the members tab for a department without tools', () => {
    render(page());
    expect(screen.getByRole('tab', { name: /Członkowie/ })).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /Zadania/ })).toBeNull();
    expect(screen.queryByRole('tab', { name: /Magazyn/ })).toBeNull();
  });

  it('shows only tabs of enabled tools and gates their queries', () => {
    detailTools = ['inventory'];
    render(page());
    expect(screen.getByRole('tab', { name: /Magazyn/ })).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /Zadania/ })).toBeNull();
    expect(vi.mocked(useDepartmentInventory).mock.calls.at(-1)?.[1]).toBe(true);
    expect(vi.mocked(useTaskList).mock.calls.at(-1)?.[1]).toBe(false);
  });

  it('hides the tasks tab without CAN_VIEW_TASKS', () => {
    detailTools = ['tasks'];
    permissions = ['CAN_VIEW_DEPARTMENTS'];
    render(page());
    expect(screen.queryByRole('tab', { name: /Zadania/ })).toBeNull();
  });

  it('shows the tasks tab with both permissions', () => {
    detailTools = ['tasks'];
    render(page());
    expect(screen.getByRole('tab', { name: /Zadania/ })).toBeInTheDocument();
  });

  it('falls back to members when the active tool gets disabled', () => {
    detailTools = ['inventory'];
    const view = render(page());
    fireEvent.click(screen.getByRole('tab', { name: /Magazyn/ }));
    expect(screen.getByRole('tab', { name: /Magazyn/ })).toHaveAttribute('aria-selected', 'true');

    detailTools = [];
    view.rerender(page());
    expect(screen.queryByRole('tab', { name: /Magazyn/ })).toBeNull();
    expect(screen.getByRole('tab', { name: /Członkowie/ })).toHaveAttribute('aria-selected', 'true');
  });

  it('renders an icon svg in the list and header, default for an empty icon', () => {
    detailIcon = '';
    const { container } = render(page());
    expect(container.querySelectorAll('nav[aria-label="Lista działów"] svg').length).toBe(2);
    expect(container.querySelector('h2 svg')).not.toBeNull();
    expect(container.textContent).not.toContain('hammer');
  });
});
