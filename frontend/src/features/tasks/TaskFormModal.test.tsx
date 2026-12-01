import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import TaskFormModal from './TaskFormModal';

vi.mock('@/hooks/useVolunteers', () => ({
  useVolunteerList: () => ({
    data: [
      { id: 1, full_name: 'Anna Kowalska' },
      { id: 2, full_name: 'Jan Nowak' },
    ],
  }),
}));

describe('TaskFormModal', () => {
  beforeEach(() => vi.clearAllMocks());

  it('has no department or event pickers and saves with the given department', () => {
    const onSave = vi.fn();
    render(<TaskFormModal task={null} departmentId={7} onClose={vi.fn()} onSave={onSave} isPending={false} />);
    expect(screen.queryByLabelText(/Dział/)).toBeNull();
    expect(screen.queryByLabelText(/Wydarzenie/)).toBeNull();
    fireEvent.change(screen.getByLabelText(/Tytuł/), { target: { value: 'Zadanie' } });
    fireEvent.submit(screen.getByLabelText(/Tytuł/).closest('form') as HTMLFormElement);
    expect(onSave.mock.calls[0]?.[0].data.department_id).toBe(7);
  });

  it('filters volunteers by name and surname', () => {
    render(<TaskFormModal task={null} departmentId={7} onClose={vi.fn()} onSave={vi.fn()} isPending={false} />);
    fireEvent.change(screen.getByLabelText('Szukaj wolontariusza'), { target: { value: 'nowak' } });
    expect(screen.getByText('Jan Nowak')).toBeInTheDocument();
    expect(screen.queryByText('Anna Kowalska')).toBeNull();
  });

  it('builds the checklist item by item and saves a pending item too', () => {
    const onSave = vi.fn();
    render(<TaskFormModal task={null} departmentId={7} onClose={vi.fn()} onSave={onSave} isPending={false} />);
    const input = screen.getByLabelText(/Checklista/);
    fireEvent.change(input, { target: { value: 'Kupić produkty' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    fireEvent.change(input, { target: { value: 'Spakować' } });
    fireEvent.click(screen.getByRole('button', { name: 'Dodaj' }));
    fireEvent.change(input, { target: { value: 'Rozwieźć' } });
    fireEvent.click(screen.getByLabelText('Usuń punkt: Spakować'));
    fireEvent.change(screen.getByLabelText(/Tytuł/), { target: { value: 'Zadanie' } });
    fireEvent.submit(screen.getByLabelText(/Tytuł/).closest('form') as HTMLFormElement);
    expect(onSave.mock.calls[0]?.[0].data.checklist).toEqual(['Kupić produkty', 'Rozwieźć']);
  });
});
