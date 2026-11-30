import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import DepartmentFormModal from './DepartmentFormModal';

vi.mock('@/hooks/useDepartments', () => ({
  useDepartmentTools: () => ({
    data: [
      { key: 'tasks', label: 'Zadania' },
      { key: 'inventory', label: 'Magazyn' },
    ],
    isLoading: false,
  }),
}));
import type { DepartmentListItem } from '@/types';

const department = (overrides: Partial<DepartmentListItem> = {}): DepartmentListItem => ({
  id: 4,
  name: 'Remonty',
  icon: 'hammer',
  description: '',
  is_archived: false,
  member_count: 0,
  tools: [],
  ...overrides,
});

const renderForm = (dept: DepartmentListItem | null) => {
  const onSave = vi.fn();
  render(<DepartmentFormModal department={dept} onClose={vi.fn()} onSave={onSave} isPending={false} />);
  return onSave;
};

describe('DepartmentFormModal', () => {
  it('lists tools from the catalog in a dropdown, none selected by default', () => {
    const onSave = renderForm(null);
    expect(screen.queryAllByRole('option')).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: 'Wybierz narzędzia' }));
    expect(screen.getByRole('option', { name: 'Zadania' })).toHaveAttribute('aria-selected', 'false');
    expect(screen.getByRole('option', { name: 'Magazyn' })).toHaveAttribute('aria-selected', 'false');
    fireEvent.change(screen.getByLabelText(/Nazwa/), { target: { value: 'Nowy' } });
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz' }));
    expect(onSave).toHaveBeenCalledWith({ id: null, data: { name: 'Nowy', description: '', tools: [] } });
  });

  it('shows enabled tools when editing and saves toggled ones', () => {
    const onSave = renderForm(department({ tools: ['tasks'] }));
    expect(screen.getByRole('button', { name: 'Wybierz narzędzia' })).toHaveTextContent('Zadania');
    fireEvent.click(screen.getByRole('button', { name: 'Wybierz narzędzia' }));
    expect(screen.getByRole('option', { name: 'Zadania' })).toHaveAttribute('aria-selected', 'true');
    fireEvent.click(within(screen.getByRole('option', { name: 'Magazyn' })).getByRole('button'));
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz' }));
    expect(onSave.mock.calls[0]?.[0].data.tools).toEqual(['tasks', 'inventory']);
  });

  it('offers an icon grid instead of a text input and sends the picked icon', () => {
    const onSave = renderForm(department());
    expect(screen.queryByRole('textbox', { name: /Ikona/i })).toBeNull();
    expect(screen.queryAllByRole('radio')).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: 'Wybierz ikonę' }));
    expect(screen.getByRole('radio', { name: 'hammer' })).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(screen.getByRole('radio', { name: 'music' }));
    expect(screen.queryAllByRole('radio')).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz' }));
    expect(onSave.mock.calls[0]?.[0].data.icon).toBe('music');
  });

  it('omits the icon for a department with a legacy emoji icon', () => {
    const onSave = renderForm(department({ icon: '🔨' }));
    fireEvent.click(screen.getByRole('button', { name: 'Wybierz ikonę' }));
    expect(screen.queryAllByRole('radio', { checked: true })).toHaveLength(0);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryAllByRole('radio')).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz' }));
    expect(onSave.mock.calls[0]?.[0].data).not.toHaveProperty('icon');
  });
});
