import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import DepartmentTasksTab from './DepartmentTasksTab';
import { useTaskList } from '@/hooks/useTasks';
import type { DepartmentDetail } from '@/types';

let permissions: string[] = [];

vi.mock('@/hooks/usePermissions', () => ({
  useHasPermission: (code: string) => ({ hasPermission: permissions.includes(code) }),
}));
vi.mock('@/hooks/useVolunteers', () => ({
  useVolunteerList: () => ({ data: [{ id: 3, full_name: 'Jan Kowalski', email: 'j@x.pl' }] }),
}));
vi.mock('@/hooks/useTasks', () => ({
  useTaskList: vi.fn(),
  useTaskActions: () => ({
    save: { mutate: vi.fn(), isPending: false },
    remove: { mutate: vi.fn(), isPending: false },
    addItem: { mutate: vi.fn(), isPending: false },
    updateItem: { mutate: vi.fn(), isPending: false },
    removeItem: { mutate: vi.fn(), isPending: false },
  }),
}));
vi.mock('@/features/tasks/TaskFormModal', () => ({
  default: (props: { lockedDepartmentId?: number | null }) => (
    <p>{`Formularz zadania dział ${props.lockedDepartmentId}`}</p>
  ),
}));

const department = { id: 7, name: 'Remonty', icon: 'hammer', tools: ['tasks'] } as unknown as DepartmentDetail;

const task = {
  id: 1,
  title: 'Pomalować ścianę',
  description: '',
  status: 'DO_ZROBIENIA',
  department_id: 7,
  department_name: 'Remonty',
  event_id: null,
  event_title: null,
  due_date: null,
  completed_at: null,
  checklist: [],
  assignees: [],
  checklist_done: 0,
  checklist_total: 0,
};

const mockList = (value: Record<string, unknown>) =>
  vi.mocked(useTaskList).mockReturnValue({
    data: [],
    isLoading: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
    ...value,
  } as unknown as ReturnType<typeof useTaskList>);

describe('DepartmentTasksTab', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    permissions = ['CAN_MANAGE_TASKS'];
  });

  it('lists tasks of the department and filters by status', () => {
    mockList({ data: [task] });
    render(<DepartmentTasksTab department={department} />);
    expect(screen.getByText('Pomalować ścianę')).toBeInTheDocument();
    expect(vi.mocked(useTaskList).mock.calls.at(-1)?.[0]).toMatchObject({ departmentId: 7 });

    fireEvent.click(screen.getByRole('button', { name: /Filtry/ }));
    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'ZROBIONE' } });
    expect(vi.mocked(useTaskList).mock.calls.at(-1)?.[0]).toMatchObject({
      departmentId: 7,
      status: 'ZROBIONE',
    });
  });

  it('shows an empty state and a retry on load error', () => {
    mockList({ data: [] });
    const { unmount } = render(<DepartmentTasksTab department={department} />);
    expect(screen.getByText('Brak zadań w tym dziale')).toBeInTheDocument();
    unmount();

    const refetch = vi.fn();
    mockList({ data: undefined, isError: true, refetch });
    render(<DepartmentTasksTab department={department} />);
    fireEvent.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));
    expect(refetch).toHaveBeenCalled();
  });

  it('opens the form locked to the department', () => {
    mockList({});
    render(<DepartmentTasksTab department={department} />);
    fireEvent.click(screen.getByRole('button', { name: '+ Dodaj zadanie' }));
    expect(screen.getByText('Formularz zadania dział 7')).toBeInTheDocument();
  });

  it('hides adding without CAN_MANAGE_TASKS', () => {
    permissions = [];
    mockList({});
    render(<DepartmentTasksTab department={department} />);
    expect(screen.queryByRole('button', { name: '+ Dodaj zadanie' })).toBeNull();
  });
});
