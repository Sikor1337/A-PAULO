import { describe, expect, it } from 'vitest';
import { compareById, compareByStatusThenName } from './beneficiarySort';
import type { Beneficiary } from '@/types';

const make = (id: number, full_name: string, status: Beneficiary['status']): Beneficiary =>
  ({ id, full_name, status }) as Beneficiary;

describe('beneficiarySort', () => {
  it('compareByStatusThenName puts OBECNY first then sorts by surname', () => {
    const rows = [
      make(1, 'Ewa Zielińska', 'BYŁY'),
      make(2, 'Jan Nowak', 'OBECNY'),
      make(3, 'Adam Abacki', 'BYŁY'),
      make(4, 'Anna Kowalska', 'OBECNY'),
    ];

    const sorted = [...rows].sort(compareByStatusThenName).map((row) => row.full_name);

    expect(sorted).toEqual(['Anna Kowalska', 'Jan Nowak', 'Adam Abacki', 'Ewa Zielińska']);
  });

  it('breaks surname ties by full name', () => {
    const rows = [make(1, 'Piotr Nowak', 'OBECNY'), make(2, 'Anna Nowak', 'OBECNY')];

    expect([...rows].sort(compareByStatusThenName).map((row) => row.full_name)).toEqual(['Anna Nowak', 'Piotr Nowak']);
  });

  it('compareById sorts ids numerically', () => {
    const rows = [make(10, 'A', 'OBECNY'), make(2, 'B', 'OBECNY')];

    expect([...rows].sort(compareById).map((row) => row.id)).toEqual([2, 10]);
    expect(compareById(rows[0], rows[0])).toBe(0);
  });
});
