import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { buildBeneficiaryColumns } from './beneficiaryColumns';
import { compareById } from './beneficiarySort';
import type { Beneficiary } from '@/types';

const handlers = { onSelect: vi.fn(), onEdit: vi.fn(), onDelete: vi.fn() };

const beneficiary = {
  id: 7,
  full_name: 'Jan Nowak',
  address: 'ul. A 1',
  phone: '123',
  group_name: 'Grupa A',
  group_color: '#1d4ed8',
  bo_enrolled: false,
  status: 'OBECNY',
} as Beneficiary;

describe('buildBeneficiaryColumns', () => {
  it('beneficiaryColumns includes Nr column for read-only user', () => {
    const columns = buildBeneficiaryColumns({ ...handlers, canManage: false });

    expect(columns.map((column) => column.id)).toEqual(['id', 'full_name', 'address', 'phone', 'group_name', 'bo_enrolled', 'status']);
    expect(columns[0].header).toBe('Nr');
    expect(columns[0].render(beneficiary)).toBe(7);
    expect(compareById({ ...beneficiary, id: 10 }, { ...beneficiary, id: 2 })).toBeGreaterThan(0);
  });

  it('adds actions for a user who can manage beneficiaries', () => {
    const columns = buildBeneficiaryColumns({ ...handlers, canManage: true });

    expect(columns.at(-1)?.id).toBe('actions');
  });

  it('renders the status badge and the group colour', () => {
    const columns = buildBeneficiaryColumns({ ...handlers, canManage: false });
    const status = columns.find((column) => column.id === 'status');
    const group = columns.find((column) => column.id === 'group_name');

    render(
      <>
        {status?.render(beneficiary)}
        {group?.render(beneficiary)}
      </>,
    );

    expect(screen.getByText('OBECNY')).toBeInTheDocument();
    expect(screen.getByTestId('group-color')).toHaveStyle({ backgroundColor: '#1d4ed8' });
  });
});
