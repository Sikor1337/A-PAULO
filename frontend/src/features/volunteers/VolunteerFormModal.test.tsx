import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import VolunteerFormModal from './VolunteerFormModal';
import type { Volunteer } from '@/types';

vi.mock('@/hooks/useUnsavedChanges', () => ({ useUnsavedChanges: () => () => true }));
vi.mock('@/hooks/useFunctions', () => ({
  useFunctions: () => ({ data: [], save: { mutate: vi.fn(), isPending: false } }),
}));

const select = (container: HTMLElement, name: string) => container.querySelector(`select[name="${name}"]`) as HTMLSelectElement;

const renderModal = (volunteer: Volunteer | null) => {
  const onSave = vi.fn();
  const { container } = render(
    <QueryClientProvider client={new QueryClient()}>
      <VolunteerFormModal volunteer={volunteer} onClose={vi.fn()} onSave={onSave} isPending={false} />
    </QueryClientProvider>,
  );
  return { onSave, container };
};

describe('VolunteerFormModal', () => {
  it('VolunteerFormModal defaults status to Nowy', () => {
    const { container } = renderModal(null);

    const status = select(container, 'status');
    expect(status.value).toBe('Nowy');
    expect(Array.from(status.options).map((option) => option.value)).toEqual(['Nowy', 'Aktywny', 'Były']);
  });

  it('keeps the existing status when editing', () => {
    const { container } = renderModal({ id: 1, full_name: 'Anna', email: 'a@x.pl', phone: '123 456 789', status: 'Aktywny', readiness: 'BRAK' } as Volunteer);

    expect(select(container, 'status').value).toBe('Aktywny');
  });

  it('VolunteerFormModal submits readiness', async () => {
    const { onSave, container } = renderModal({
      id: 1,
      full_name: 'Anna Nowak',
      email: 'anna@example.com',
      phone: '123 456 789',
      status: 'Nowy',
      readiness: 'BRAK',
      join_date: '2026-01-01',
      function_ids: [],
    } as unknown as Volunteer);

    fireEvent.change(select(container, 'readiness'), { target: { value: 'GOTOWY' } });
    fireEvent.click(screen.getByRole('button', { name: /Zatwierdź/ }));

    await waitFor(() => expect(onSave).toHaveBeenCalled());
    expect(onSave.mock.calls[0][0].data).toEqual(expect.objectContaining({ readiness: 'GOTOWY' }));
  });

  it('saves without a join date as null', async () => {
    const { onSave, container } = renderModal({
      id: 1,
      full_name: 'Anna Nowak',
      email: 'anna@example.com',
      phone: '123 456 789',
      status: 'Nowy',
      readiness: 'BRAK',
      join_date: '2026-01-01',
      function_ids: [],
    } as unknown as Volunteer);

    const dateInput = container.querySelector('input[name="join_date"]') as HTMLInputElement;
    fireEvent.change(dateInput, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: /Zatwierdź/ }));

    await waitFor(() => expect(onSave).toHaveBeenCalled());
    expect(onSave.mock.calls[0][0].data.join_date).toBeNull();
  });
});
