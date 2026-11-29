import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { buildVolunteerColumns } from './volunteerColumns';
import type { Volunteer } from '@/types';

const handlers = {
  onSelect: vi.fn(),
  onEdit: vi.fn(),
  onDelete: vi.fn(),
};

const column = (id: string) => buildVolunteerColumns({ ...handlers, canManage: true }).find((item) => item.id === id)!;

const volunteer = (overrides: Partial<Volunteer>) =>
  ({ id: 1, full_name: 'Anna', status: 'Aktywny', readiness: 'BRAK', assigned_beneficiaries: [], ...overrides }) as Volunteer;

describe('buildVolunteerColumns', () => {
  it('keeps data columns and hides only actions for a read-only user', () => {
    const columns = buildVolunteerColumns({ ...handlers, canManage: false });

    expect(columns.map((item) => item.id)).toEqual([
      'full_name',
      'email',
      'phone',
      'assigned_groups',
      'beneficiaries',
      'functions',
      'status',
    ]);
  });

  it('adds actions for a user with volunteer management permission', () => {
    const columns = buildVolunteerColumns({ ...handlers, canManage: true });

    expect(columns.at(-1)?.id).toBe('actions');
  });

  it('volunteerColumns shows assigned beneficiaries or readiness marker', () => {
    const renderCell = column('beneficiaries').render;
    const { rerender } = render(<>{renderCell(volunteer({ assigned_beneficiaries: ['Jan Nowak', 'Ewa Kot'] }))}</>);
    expect(screen.getByText('Jan Nowak')).toBeInTheDocument();
    expect(screen.getByText('Ewa Kot')).toBeInTheDocument();

    rerender(<>{renderCell(volunteer({ readiness: 'GOTOWY' }))}</>);
    expect(screen.getByText('Gotowy na podopiecznego')).toBeInTheDocument();

    rerender(<>{renderCell(volunteer({ readiness: 'NIE_CHCE' }))}</>);
    expect(screen.getByText('Nie chce podopiecznego')).toBeInTheDocument();

    rerender(<>{renderCell(volunteer({ readiness: 'BRAK' }))}</>);
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('volunteerColumns allows delete for Nowy and Aktywny but not Były', () => {
    const actions = column('actions').render;
    const buttonCount = (status: Volunteer['status']) => {
      const { container, unmount } = render(<>{actions(volunteer({ status }))}</>);
      const count = container.querySelectorAll('button').length;
      unmount();
      return count;
    };

    expect(buttonCount('Nowy')).toBe(2);
    expect(buttonCount('Aktywny')).toBe(2);
    expect(buttonCount('Były')).toBe(1);
  });
});
