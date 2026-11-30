import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import TaskFormModal from './TaskFormModal';

vi.mock('@/hooks/useDepartments', () => ({
  useDepartmentList: () => ({
    data: [
      { id: 7, name: 'Remonty', icon: 'hammer' },
      { id: 8, name: 'Media', icon: '' },
    ],
  }),
}));
vi.mock('@/hooks/useVolunteers', () => ({ useVolunteerList: () => ({ data: [] }) }));
vi.mock('@/hooks/useCalendar', () => ({ useCalendarEvents: () => ({ data: [] }) }));

describe('TaskFormModal', () => {
  beforeEach(() => vi.clearAllMocks());

  it('labels departments by name without the raw icon id', () => {
    render(<TaskFormModal task={null} onClose={vi.fn()} onSave={vi.fn()} isPending={false} />);
    expect(screen.getByRole('option', { name: 'Remonty' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Media' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /hammer/ })).toBeNull();
  });

  it('locks the department to the given id', () => {
    const onSave = vi.fn();
    render(
      <TaskFormModal task={null} lockedDepartmentId={7} onClose={vi.fn()} onSave={onSave} isPending={false} />,
    );
    const select = screen.getByLabelText(/Dział/);
    expect(select).toBeDisabled();
    expect(select).toHaveValue('7');
    fireEvent.change(screen.getByLabelText(/Tytuł/), { target: { value: 'Zadanie' } });
    fireEvent.submit(screen.getByLabelText(/Tytuł/).closest('form') as HTMLFormElement);
    expect(onSave.mock.calls[0]?.[0].data.department_id).toBe(7);
  });
});
